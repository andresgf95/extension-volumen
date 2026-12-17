/*
 * Motor de audio de la pestaña.
 * Vive en el content script (mundo aislado) para sobrevivir al cierre del popup
 * y detectar elementos de audio/video que aparecen después (SPAs, reproductores).
 */
(() => {
    'use strict';

    const READY_KEY = '__volumeAmplifierEngineReady';
    if (globalThis[READY_KEY]) return;
    globalThis[READY_KEY] = true;

    const MIN_GAIN = 0;
    const MAX_GAIN = 600;
    const SMOOTHING_SECONDS = 0.015;

    let currentGain = 100;
    let previousGain = 100;
    let audioContext = null;
    let gainNode = null;
    let scanQueued = false;
    let explicitlySet = false;

    /** element -> 'ok' | 'drm' | 'cors' | 'error' */
    const tracked = new Map();

    function clampGain(value) {
        const number = Number(value);
        if (!Number.isFinite(number)) return currentGain;
        return Math.min(MAX_GAIN, Math.max(MIN_GAIN, Math.round(number / 10) * 10));
    }

    function ensureAudio() {
        if (audioContext) return true;
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Context) return false;

        try {
            audioContext = new Context();
            gainNode = audioContext.createGain();
            gainNode.gain.value = currentGain / 100;
            gainNode.connect(audioContext.destination);
            // Los contextos pueden nacer suspendidos por la política de autoplay.
            audioContext.resume().catch(() => {});
            return true;
        } catch (error) {
            console.warn('Volume Amplifier: no se pudo crear el grafo de audio', error);
            audioContext = null;
            gainNode = null;
            return false;
        }
    }

    function applyGain() {
        if (!audioContext || !gainNode) return;
        const now = audioContext.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setTargetAtTime(currentGain / 100, now, SMOOTHING_SECONDS);
    }

    /**
     * Un elemento Multimedia con recurso cross-origin sin atributo crossorigin
     * produce SILENCIO al conectarlo a un MediaElementAudioSourceNode. En ese caso
     * no lo enganchamos: el usuario sigue oyendo el audio original y se le avisa.
     */
    function mediaProblem(element) {
        try {
            if (element.mediaKeys) return 'drm';

            const source = element.currentSrc || element.src;
            if (!source) return null;

            const url = new URL(source, location.href);
            if (['blob:', 'data:', 'filesystem:'].includes(url.protocol)) return null;
            const hasCorsAttribute = element.crossOrigin !== null && element.crossOrigin !== '';
            if (url.origin !== location.origin && !hasCorsAttribute) return 'cors';
        } catch (error) {
            // URL relativa o esquema no estándar: tratamos el elemento como apto.
        }
        return null;
    }

    function connectElement(element) {
        if (tracked.has(element)) return;
        // Un elemento recién insertado puede no tener src todavía. Esperamos a
        // loadedmetadata/play para decidir, si no podríamos conectarlo antes de
        // saber si su recurso es cross-origin (y dejarlo en silencio).
        if (!element.currentSrc && !element.src) return;

        const problem = mediaProblem(element);
        if (problem) {
            tracked.set(element, problem);
            return;
        }

        if (!ensureAudio()) {
            tracked.set(element, 'error');
            return;
        }

        try {
            const source = audioContext.createMediaElementSource(element);
            source.connect(gainNode);
            tracked.set(element, 'ok');
        } catch (error) {
            tracked.set(element, 'error');
        }
    }

    function scan() {
        document.querySelectorAll('audio, video').forEach(connectElement);
    }

    function queueScan() {
        if (scanQueued) return;
        scanQueued = true;
        requestAnimationFrame(() => {
            scanQueued = false;
            scan();
        });
    }

    function status() {
        const reasons = { ok: 0, drm: 0, cors: 0, error: 0 };
        tracked.forEach((reason) => {
            if (reason in reasons) reasons[reason] += 1;
        });

        const elementsOnPage = document.querySelectorAll('audio, video').length;
        let state;
        if (reasons.ok === 0 && (reasons.drm || reasons.cors || reasons.error)) {
            state = 'blocked';
        } else if (elementsOnPage === 0 || reasons.ok === 0) {
            state = 'no-media';
        } else if (audioContext && audioContext.state === 'suspended') {
            state = 'suspended';
        } else {
            state = 'ready';
        }

        return {
            gain: currentGain,
            state,
            reasons,
            mediaCount: reasons.ok,
            audioState: audioContext ? audioContext.state : 'none'
        };
    }

    function setGain(value) {
        currentGain = clampGain(value);
        if (currentGain > 0) previousGain = currentGain;
        if (!ensureAudio()) return status();
        applyGain();
        scan();
        return status();
    }

    document.addEventListener('play', queueScan, true);
    document.addEventListener('loadedmetadata', queueScan, true);

    if (document.documentElement) {
        const observer = new MutationObserver(queueScan);
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    // Listener async: Chrome usa el Promise resuelto como respuesta (Chrome 99+).
    chrome.runtime.onMessage.addListener(async (message) => {
        if (!message || typeof message.type !== 'string' || !message.type.startsWith('fader:')) {
            return undefined;
        }

        switch (message.type) {
            case 'fader:set':
                explicitlySet = true;
                return setGain(message.value);
            case 'fader:get':
                scan();
                return status();
            case 'fader:toggle': {
                explicitlySet = true;
                const next = currentGain === 0 ? previousGain : 0;
                return setGain(next);
            }
            default:
                return undefined;
        }
    });

    async function announceReady() {
        try {
            const response = await chrome.runtime.sendMessage({ type: 'fader:ready' });
            if (!explicitlySet && response && Number.isFinite(response.gain)) {
                setGain(response.gain);
            }
        } catch (error) {
            console.warn('Fader: no se pudo recuperar el volumen guardado', error);
        }
    }

    scan();
    announceReady();
})();
