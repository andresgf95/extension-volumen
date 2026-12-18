const slider = document.getElementById('volumeSlider');
const output = document.getElementById('volumeOutput');
const resetButton = document.getElementById('resetButton');
const statusMessage = document.getElementById('statusMessage');
const siteHost = document.getElementById('siteHost');
const siteState = document.getElementById('siteState');
const pinButton = document.getElementById('pinButton');
const planStatus = document.getElementById('planStatus');
const proSection = document.getElementById('proSection');
const proButton = document.getElementById('proButton');
const advanced = document.getElementById('advanced');
const limiterToggle = document.getElementById('limiterToggle');
const eqSliders = {
    low: document.getElementById('eqLow'),
    mid: document.getElementById('eqMid'),
    high: document.getElementById('eqHigh')
};
const eqOutputs = {
    low: document.getElementById('eqLowOut'),
    mid: document.getElementById('eqMidOut'),
    high: document.getElementById('eqHighOut')
};
const presetButtons = [...document.querySelectorAll('.preset')];
const onboarding = document.getElementById('onboarding');
const onbStep = document.getElementById('onbStep');
const onbTitle = document.getElementById('onbTitle');
const onbBody = document.getElementById('onbBody');
const onbNext = document.getElementById('onbNext');
const onbSkip = document.getElementById('onbSkip');

const APPLY_DEBOUNCE_MS = 120;
const TAB_VOLUMES_KEY = 'tabVolumes';
const FREE_MAX_GAIN = 300;
const FREE_MAX_SITES = 3;

let tabId = null;
let origin = null;
let currentGain = 100;
let siteConfigured = false;
let siteCount = 0;
let isPro = false;
let applyTimeoutId = null;
let lastStatusKey = '';
let onboardingStep = 1;

function t(key, values = {}) {
    let message = key;
    try {
        message = chrome.i18n.getMessage(key) || key;
    } catch (error) {
        // Vista previa fuera de la extensión.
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

function syncRangeUI(element) {
    element.style.setProperty('--control-value', element.value);
    element.style.setProperty('--attr-min', element.min);
    element.style.setProperty('--attr-max', element.max);
}

function updateValueUI(value) {
    currentGain = value;
    output.textContent = `${value}%`;
    slider.setAttribute('aria-valuetext', t('valueText', { value }));
    syncRangeUI(slider);
    presetButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.gain) === value));
    });
}

function readSettingsUI() {
    return {
        limiter: limiterToggle.checked,
        eq: {
            low: Number(eqSliders.low.value),
            mid: Number(eqSliders.mid.value),
            high: Number(eqSliders.high.value)
        }
    };
}

function loadSettingsUI(settings = {}) {
    limiterToggle.checked = !!settings.limiter;
    for (const band of ['low', 'mid', 'high']) {
        const value = settings.eq?.[band] ?? 0;
        eqSliders[band].value = value;
        eqOutputs[band].textContent = t('dbText', { value });
        syncRangeUI(eqSliders[band]);
    }
}

function applyProUI() {
    slider.max = String(isPro ? 600 : FREE_MAX_GAIN);
    if (!isPro && currentGain > FREE_MAX_GAIN) {
        slider.value = FREE_MAX_GAIN;
        updateValueUI(FREE_MAX_GAIN);
    }
    syncRangeUI(slider);

    if (!isPro) {
        limiterToggle.checked = false;
        for (const band of ['low', 'mid', 'high']) {
            eqSliders[band].value = 0;
            eqOutputs[band].textContent = t('dbText', { value: 0 });
            syncRangeUI(eqSliders[band]);
        }
    }

    advanced.hidden = !isPro;
    proSection.hidden = isPro;
    proButton.textContent = t(isPro ? 'managePlan' : 'proButton');
    planStatus.hidden = false;
    planStatus.textContent = t(isPro ? 'proActive' : 'freeLimit');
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
    } else if (currentGain === 0) {
        setStatus('', 'neutral');
        setSiteState(t('stateMuted'), 'warn');
    } else {
        setStatus('', 'neutral');
        setSiteState(currentGain > 100 ? t('stateBoosted') : t('stateOk'), 'ok');
    }
}

function disableControls() {
    slider.disabled = true;
    resetButton.disabled = true;
    presetButtons.forEach((button) => { button.disabled = true; });
    pinButton.disabled = true;
    limiterToggle.disabled = true;
    Object.values(eqSliders).forEach((element) => { element.disabled = true; });
    proButton.disabled = true;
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

async function persist(value, settings) {
    const data = await chrome.storage.session.get(TAB_VOLUMES_KEY);
    const tabVolumes = data[TAB_VOLUMES_KEY] || {};
    tabVolumes[String(tabId)] = value;
    await chrome.storage.session.set({ [TAB_VOLUMES_KEY]: tabVolumes });

    const syncData = await chrome.storage.sync.get('sites');
    const update = { currentVolume: value, settings };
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

async function applySettingsToEngine() {
    const settings = { gain: currentGain, ...readSettingsUI() };
    const result = await sendToContent({ type: 'fader:setSettings', settings });
    renderStatus(result);
    if (!result) return;

    try {
        await persist(currentGain, settings);
        track('boost_applied');
    } catch (error) {
        console.warn('Fader: no se pudo guardar el volumen', error);
    }
}

function scheduleApply() {
    if (applyTimeoutId) clearTimeout(applyTimeoutId);
    applyTimeoutId = setTimeout(() => {
        applyTimeoutId = null;
        applySettingsToEngine();
    }, APPLY_DEBOUNCE_MS);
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

async function loadLicense() {
    try {
        // Refresca al abrir el popup: el pago ocurre en otra pestaña y el caché
        // del service worker podría todavía decir "no pagado".
        const response = await chrome.runtime.sendMessage({ type: 'fader:refreshLicense' });
        isPro = !!(response && response.isPro);
    } catch (error) {
        isPro = false;
    }
}

async function init() {
    applyI18n();
    await loadLicense();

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
    let settings = { limiter: false, eq: { low: 0, mid: 0, high: 0 } };
    try {
        const [sessionData, syncData] = await Promise.all([
            chrome.storage.session.get(TAB_VOLUMES_KEY),
            chrome.storage.sync.get(['currentVolume', 'sites', 'settings'])
        ]);
        const sites = syncData.sites || {};
        siteCount = Object.keys(sites).length;
        siteConfigured = !!(origin && sites[origin]);
        settings = syncData.settings || settings;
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

    if (!isPro) {
        value = Math.min(value, FREE_MAX_GAIN);
        settings = { limiter: false, eq: { low: 0, mid: 0, high: 0 } };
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
    loadSettingsUI(settings);
    applyProUI();
    updatePinUI();
    renderStatus(await sendToContent({ type: 'fader:setSettings', settings: { ...settings, gain: value } }));
    track('popup_open');
    await maybeShowOnboarding();
}

slider.addEventListener('input', (event) => {
    updateValueUI(Number(event.target.value));
    scheduleApply();
});

resetButton.addEventListener('click', () => {
    if (applyTimeoutId) {
        clearTimeout(applyTimeoutId);
        applyTimeoutId = null;
    }
    slider.value = 100;
    updateValueUI(100);
    applySettingsToEngine();
});

presetButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const value = Math.min(Number(button.dataset.gain), isPro ? 600 : FREE_MAX_GAIN);
        if (applyTimeoutId) {
            clearTimeout(applyTimeoutId);
            applyTimeoutId = null;
        }
        slider.value = value;
        updateValueUI(value);
        applySettingsToEngine();
    });
});

limiterToggle.addEventListener('change', scheduleApply);
for (const element of Object.values(eqSliders)) {
    element.addEventListener('input', () => {
        eqOutputs[element.id.replace('eq', '').toLowerCase()].textContent = t('dbText', { value: element.value });
        syncRangeUI(element);
        scheduleApply();
    });
}

pinButton.addEventListener('click', async () => {
    if (!origin) return;

    if (siteConfigured) {
        siteConfigured = false;
        siteCount = Math.max(0, siteCount - 1);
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

    if (!isPro && siteCount >= FREE_MAX_SITES) {
        setStatus(t('sitesLimit'), 'warn', '!');
        return;
    }

    // Permiso opcional: la llamada va primero, dentro del gesto del clic.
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
    siteCount += 1;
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

proButton.addEventListener('click', async () => {
    const opened = await chrome.runtime.sendMessage({ type: 'fader:openPayment' }).catch(() => false);
    if (!opened) setStatus(t('proNeeded'), 'warn', '!');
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
