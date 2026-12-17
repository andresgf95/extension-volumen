/*
 * Motor de audio de Fader.
 * Cadena: media -> gain -> EQ (3 bandas) -> bus -> [limitador] -> destination
 * El limitador se puede bypassar sin reconstruir el grafo.
 */
(() => {
    'use strict';

    const READY_KEY = '__faderEngineReadyV2';
    if (globalThis[READY_KEY]) return;
    globalThis[READY_KEY] = true;

    const MIN_GAIN = 0;
    const MAX_GAIN = 600;
    const EQ_RANGE = 12;
    const SMOOTHING_SECONDS = 0.015;

    let settings = { gain: 100, limiter: false, eq: { low: 0, mid: 0, high: 0 } };
    let previousGain = 100;
    let explicitlySet = false;
    let scanQueued = false;
    let limiterOn = false;

    let audioContext = null;
    let gainNode = null;
    let lowFilter = null;
    let midFilter = null;
    let highFilter = null;
    let outputBus = null;
    let compressor = null;
    let shaper = null;

    /** element -> 'ok' | 'drm' | 'cors' | 'error' */
    const tracked = new Map();

    function clamp(value, min, max, fallback) {
        const number = Number(value);
        if (!Number.isFinite(number)) return fallback;
        return Math.min(max, Math.max(min, number));
    }

    function softClipCurve() {
        const size = 2048;
        const curve = new Float32Array(size);
        const drive = 1.5;
        const normalizer = Math.tanh(drive);
        for (let i = 0; i < size; i += 1) {
            const x = (i / (size - 1)) * 2 - 1;
            curve[i] = Math.tanh(x * drive) / normalizer;
        }
        return curve;
    }

    function ensureAudio() {
        if (audioContext) return true;
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Context) return false;

        try {
            audioContext = new Context();
            gainNode = audioContext.createGain();
            gainNode.gain.value = settings.gain / 100;

            lowFilter = audioContext.createBiquadFilter();
            lowFilter.type = 'lowshelf';
            lowFilter.frequency.value = 120;

            midFilter = audioContext.createBiquadFilter();
            midFilter.type = 'peaking';
            midFilter.frequency.value = 1000;
            midFilter.Q.value = 1;

            highFilter = audioContext.createBiquadFilter();
            highFilter.type = 'highshelf';
            highFilter.frequency.value = 4000;

            outputBus = audioContext.createGain();

            compressor = audioContext.createDynamicsCompressor();
            compressor.threshold.value = -18;
            compressor.knee.value = 12;
            compressor.ratio.value = 8;
            compressor.attack.value = 0.003;
            compressor.release.value = 0.25;

            shaper = audioContext.createWaveShaper();
            shaper.curve = softClipCurve();
            shaper.oversample = '2x';

            gainNode.connect(lowFilter);
            lowFilter.connect(midFilter);
            midFilter.connect(highFilter);
            highFilter.connect(outputBus);
            outputBus.connect(audioContext.destination);

            applyEq();
            setLimiter(settings.limiter);
            audioContext.resume().catch(() => {});
            return true;
        } catch (error) {
            console.warn('Fader: no se pudo crear el grafo de audio', error);
            audioContext = null;
            return false;
        }
    }

    function applyGain() {
        if (!audioContext || !gainNode) return;
        const now = audioContext.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setTargetAtTime(settings.gain / 100, now, SMOOTHING_SECONDS);
    }

    function applyEq() {
        if (!lowFilter) return;
        lowFilter.gain.value = settings.eq.low;
        midFilter.gain.value = settings.eq.mid;
        highFilter.gain.value = settings.eq.high;
    }

    function setLimiter(on) {
        const enable = Boolean(on);
        if (!outputBus || enable === limiterOn) return;
        try { outputBus.disconnect(audioContext.destination); } catch (error) { /* no conectado */ }
        if (enable) {
            outputBus.connect(compressor);
            compressor.connect(shaper);
            shaper.connect(audioContext.destination);
        } else {
            try { outputBus.disconnect(compressor); } catch (error) { /* no conectado */ }
            outputBus.connect(audioContext.destination);
        }
        limiterOn = enable;
    }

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
        // Esperamos a que tenga src para decidir si es cross-origin.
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
            state,
            reasons,
            mediaCount: reasons.ok,
            audioState: audioContext ? audioContext.state : 'none',
            settings: { ...settings, eq: { ...settings.eq } },
            limiterActive: limiterOn
        };
    }

    function applySettings(next = {}) {
        settings = {
            gain: clamp(next.gain, MIN_GAIN, MAX_GAIN, settings.gain),
            limiter: typeof next.limiter === 'boolean' ? next.limiter : settings.limiter,
            eq: {
                low: clamp(next.eq?.low, -EQ_RANGE, EQ_RANGE, settings.eq.low),
                mid: clamp(next.eq?.mid, -EQ_RANGE, EQ_RANGE, settings.eq.mid),
                high: clamp(next.eq?.high, -EQ_RANGE, EQ_RANGE, settings.eq.high)
            }
        };
        if (settings.gain > 0) previousGain = settings.gain;
        if (!ensureAudio()) return status();
        applyGain();
        applyEq();
        setLimiter(settings.limiter);
        scan();
        return status();
    }

    document.addEventListener('play', queueScan, true);
    document.addEventListener('loadedmetadata', queueScan, true);
    if (document.documentElement) {
        const observer = new MutationObserver(queueScan);
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    // Chrome usa el Promise resuelto del listener como respuesta (Chrome 99+).
    chrome.runtime.onMessage.addListener(async (message) => {
        if (!message || typeof message.type !== 'string' || !message.type.startsWith('fader:')) {
            return undefined;
        }
        switch (message.type) {
            case 'fader:set':
                explicitlySet = true;
                return applySettings({ ...settings, gain: message.value });
            case 'fader:setSettings':
                explicitlySet = true;
                return applySettings(message.settings);
            case 'fader:get':
                scan();
                return status();
            case 'fader:toggle': {
                explicitlySet = true;
                return applySettings({ ...settings, gain: settings.gain === 0 ? previousGain : 0 });
            }
            default:
                return undefined;
        }
    });

    async function announceReady() {
        try {
            const response = await chrome.runtime.sendMessage({ type: 'fader:ready' });
            if (explicitlySet || !response) return;
            if (response.settings) applySettings(response.settings);
            else if (Number.isFinite(response.gain)) applySettings({ ...settings, gain: response.gain });
        } catch (error) {
            console.warn('Fader: no se pudo recuperar el volumen guardado', error);
        }
    }

    scan();
    announceReady();
})();
