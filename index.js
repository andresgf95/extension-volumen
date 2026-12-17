const slider = document.getElementById('volumeSlider');
const output = document.getElementById('volumeOutput');
const resetButton = document.getElementById('resetButton');
const statusMessage = document.getElementById('statusMessage');
const siteHost = document.getElementById('siteHost');
const siteState = document.getElementById('siteState');
const pinButton = document.getElementById('pinButton');
const presetButtons = [...document.querySelectorAll('.preset')];
const onboarding = document.getElementById('onboarding');
const onbStep = document.getElementById('onbStep');
const onbTitle = document.getElementById('onbTitle');
const onbBody = document.getElementById('onbBody');
const onbNext = document.getElementById('onbNext');
const onbSkip = document.getElementById('onbSkip');

const APPLY_DEBOUNCE_MS = 120;
const TAB_VOLUMES_KEY = 'tabVolumes';

let tabId = null;
let origin = null;
let currentGain = 100;
let siteConfigured = false;
let applyTimeoutId = null;
let lastStatusKey = '';
let onboardingStep = 1;

function t(key, values = {}) {
    let message = key;
    try {
        message = chrome.i18n.getMessage(key) || key;
    } catch (error) {
        // Fuera de una extensión (vista previa) usamos la clave como texto.
    }
    for (const [name, value] of Object.entries(values)) {
        message = message.replaceAll(`{${name}}`, String(value));
    }
    return message;
}

function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach((element) => {
        element.textContent = t(element.dataset.i18n);
    });
}

function track(event) {
    chrome.runtime.sendMessage({ type: 'fader:track', event }).catch(() => {});
}

function updateValueUI(value) {
    currentGain = value;
    output.textContent = `${value}%`;
    slider.setAttribute('aria-valuetext', t('valueText', { value }));
    slider.style.setProperty('--control-value', value);
    slider.style.setProperty('--attr-min', slider.min);
    slider.style.setProperty('--attr-max', slider.max);
    presetButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.gain) === value));
    });
}

function setStatus(text, tone, icon = '') {
    const key = `${text}|${tone}`;
    if (key === lastStatusKey) return;
    lastStatusKey = key;
    statusMessage.textContent = text ? `${icon ? `${icon} ` : ''}${text}` : '';
    if (tone) statusMessage.dataset.tone = tone;
}

function setSiteState(text, tone) {
    siteState.textContent = text;
    siteState.dataset.tone = tone;
}

function renderStatus(result) {
    if (!result) {
        setStatus(t('checkError'), 'error', '×');
        setSiteState(t('stateError'), 'error');
        return;
    }

    const { state, reasons } = result;
    if (state === 'blocked') {
        if (reasons.drm) {
            setStatus(t('drm'), 'warn', '!');
            setSiteState(t('stateProtected'), 'warn');
            track('boost_failed_drm');
        } else if (reasons.cors) {
            setStatus(t('cors'), 'warn', '!');
            setSiteState(t('stateBlocked'), 'warn');
            track('boost_failed_cors');
        } else {
            setStatus(t('connectError'), 'warn', '!');
            setSiteState(t('stateBlocked'), 'warn');
        }
    } else if (state === 'no-media') {
        setStatus(t('waitingAudio'), 'neutral', '');
        setSiteState(t('stateNoAudio'), 'neutral');
    } else if (state === 'suspended') {
        setStatus(t('suspended'), 'warn', '!');
        setSiteState(t('statePaused'), 'warn');
    } else if (result.gain === 0) {
        setStatus('', 'neutral');
        setSiteState(t('stateMuted'), 'warn');
    } else {
        setStatus('', 'neutral');
        setSiteState(result.gain > 100 ? t('stateBoosted') : t('stateOk'), 'ok');
    }
}

function disableControls() {
    slider.disabled = true;
    resetButton.disabled = true;
    presetButtons.forEach((button) => { button.disabled = true; });
    pinButton.disabled = true;
}

function isScriptableUrl(url) {
    if (!url) return true;
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function updatePinUI() {
    pinButton.setAttribute('aria-pressed', String(siteConfigured));
    pinButton.textContent = t(siteConfigured ? 'remembered' : 'remember');
    pinButton.disabled = !origin;
}

async function persist(value) {
    const data = await chrome.storage.session.get(TAB_VOLUMES_KEY);
    const tabVolumes = data[TAB_VOLUMES_KEY] || {};
    tabVolumes[String(tabId)] = value;
    await chrome.storage.session.set({ [TAB_VOLUMES_KEY]: tabVolumes });

    const syncData = await chrome.storage.sync.get('sites');
    const update = { currentVolume: value };
    if (siteConfigured && origin) {
        const sites = syncData.sites || {};
        sites[origin] = { gain: value };
        update.sites = sites;
    }
    await chrome.storage.sync.set(update);

    await chrome.action.setBadgeText({
        tabId,
        text: value === 100 ? '' : `${value}%`
    });
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#8a4b12' });
}

async function sendToContent(message) {
    if (tabId === null) return null;
    try {
        return await chrome.tabs.sendMessage(tabId, message);
    } catch (error) {
        console.warn('Fader: no se pudo hablar con la pestaña', error);
        return null;
    }
}

async function applyGain(value) {
    const result = await sendToContent({ type: 'fader:set', value });
    renderStatus(result);
    if (!result) return;

    try {
        await persist(value);
        track('boost_applied');
    } catch (error) {
        console.warn('Fader: no se pudo guardar el volumen', error);
    }
}

function renderOnboarding() {
    onbStep.textContent = t('onbStep', { step: onboardingStep });
    onbTitle.textContent = t(`onbTitle${onboardingStep}`);
    onbBody.textContent = t(`onbBody${onboardingStep}`);
    onbNext.textContent = t(onboardingStep === 3 ? 'onbDone' : 'onbNext');
}

async function finishOnboarding() {
    onboarding.hidden = true;
    try {
        await chrome.storage.local.set({ onboardingDone: true });
    } catch (error) {
        console.warn('Fader: no se pudo guardar el onboarding', error);
    }
}

async function maybeShowOnboarding() {
    try {
        const data = await chrome.storage.local.get('onboardingDone');
        if (data.onboardingDone) return;
    } catch (error) {
        return;
    }
    onboarding.hidden = false;
    onboardingStep = 1;
    renderOnboarding();
}

async function init() {
    applyI18n();

    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || tab.id === undefined) {
        setStatus(t('noActiveTab'), 'error', '×');
        disableControls();
        return;
    }
    tabId = tab.id;

    if (!isScriptableUrl(tab.url)) {
        siteHost.textContent = t('browserPage');
        setStatus(t('notAvailable'), 'warn', '!');
        setSiteState(t('stateUnavailable'), 'warn');
        disableControls();
        track('unsupported_page');
        return;
    }

    try {
        const url = new URL(tab.url);
        origin = url.origin;
        siteHost.textContent = url.hostname;
    } catch {
        siteHost.textContent = t('siteGeneric');
    }

    let value = 100;
    try {
        const [sessionData, syncData] = await Promise.all([
            chrome.storage.session.get(TAB_VOLUMES_KEY),
            chrome.storage.sync.get(['currentVolume', 'sites'])
        ]);
        const sites = syncData.sites || {};
        siteConfigured = !!(origin && sites[origin]);
        const tabVolumes = sessionData[TAB_VOLUMES_KEY] || {};
        const storedTab = tabVolumes[String(tabId)];

        if (siteConfigured && Number.isFinite(sites[origin].gain)) {
            value = sites[origin].gain;
        } else if (Number.isFinite(storedTab)) {
            value = storedTab;
        } else if (Number.isFinite(syncData.currentVolume)) {
            value = syncData.currentVolume;
        }
    } catch (error) {
        console.warn('Fader: no se pudo leer el volumen guardado', error);
    }

    try {
        await chrome.scripting.executeScript({
            target: { tabId },
            files: ['content.js']
        });
    } catch (error) {
        setStatus(t('notAvailable'), 'warn', '!');
        setSiteState(t('stateUnavailable'), 'warn');
        disableControls();
        track('unsupported_page');
        return;
    }

    slider.value = value;
    updateValueUI(value);
    updatePinUI();
    renderStatus(await sendToContent({ type: 'fader:set', value }));
    track('popup_open');
    await maybeShowOnboarding();
}

slider.addEventListener('input', (event) => {
    const value = Number(event.target.value);
    updateValueUI(value);
    if (applyTimeoutId) clearTimeout(applyTimeoutId);
    applyTimeoutId = setTimeout(() => {
        applyTimeoutId = null;
        applyGain(value);
    }, APPLY_DEBOUNCE_MS);
});

resetButton.addEventListener('click', () => {
    if (applyTimeoutId) {
        clearTimeout(applyTimeoutId);
        applyTimeoutId = null;
    }
    slider.value = 100;
    updateValueUI(100);
    applyGain(100);
});

presetButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const value = Number(button.dataset.gain);
        if (applyTimeoutId) {
            clearTimeout(applyTimeoutId);
            applyTimeoutId = null;
        }
        slider.value = value;
        updateValueUI(value);
        applyGain(value);
    });
});

pinButton.addEventListener('click', async () => {
    if (!origin) return;

    if (siteConfigured) {
        siteConfigured = false;
        try {
            const data = await chrome.storage.sync.get('sites');
            const sites = data.sites || {};
            delete sites[origin];
            await chrome.storage.sync.set({ sites });
            await chrome.runtime.sendMessage({ type: 'fader:unregister', origin });
            updatePinUI();
        } catch (error) {
            console.warn('Fader: no se pudo quitar el sitio', error);
        }
        return;
    }

    // chrome.permissions.request debe llamarse dentro del gesto del clic,
    // antes de cualquier await.
    let granted = false;
    try {
        granted = await chrome.permissions.request({ origins: [`${origin}/*`] });
    } catch (error) {
        console.warn('Fader: permiso no concedido', error);
    }
    if (!granted) {
        setStatus(t('rememberFailed'), 'error', '×');
        return;
    }

    siteConfigured = true;
    try {
        const data = await chrome.storage.sync.get('sites');
        const sites = data.sites || {};
        sites[origin] = { gain: currentGain };
        await chrome.storage.sync.set({ sites });
        await chrome.runtime.sendMessage({ type: 'fader:register', origin });
        updatePinUI();
        track('site_remembered');
    } catch (error) {
        console.warn('Fader: no se pudo guardar el sitio', error);
        setStatus(t('rememberFailed'), 'error', '×');
    }
});

onbNext.addEventListener('click', () => {
    if (onboardingStep < 3) {
        onboardingStep += 1;
        renderOnboarding();
    } else {
        finishOnboarding();
    }
});

onbSkip.addEventListener('click', finishOnboarding);

document.addEventListener('DOMContentLoaded', init);
