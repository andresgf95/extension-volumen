const TAB_VOLUMES_KEY = 'tabVolumes';
const DIAGNOSTICS_KEY = 'diagnostics';

function siteScriptId(origin) {
    let hash = 0;
    for (let i = 0; i < origin.length; i += 1) {
        hash = ((hash << 5) - hash + origin.charCodeAt(i)) | 0;
    }
    return `fader-site-${(hash >>> 0).toString(36)}`;
}

async function removeTabVolume(tabId) {
    try {
        const data = await chrome.storage.session.get(TAB_VOLUMES_KEY);
        const tabVolumes = data[TAB_VOLUMES_KEY] || {};
        const tabKey = String(tabId);
        if (!(tabKey in tabVolumes)) return;

        delete tabVolumes[tabKey];
        await chrome.storage.session.set({ [TAB_VOLUMES_KEY]: tabVolumes });
    } catch (error) {
        console.warn('Fader: no se pudo limpiar tabVolumes', error);
    }
}

/** Contadores locales, sin envío de datos. Sirven para medir fiabilidad. */
async function track(event) {
    if (!event) return;
    try {
        const data = await chrome.storage.local.get(DIAGNOSTICS_KEY);
        const diagnostics = data[DIAGNOSTICS_KEY] || { counts: {}, firstSeen: Date.now() };
        diagnostics.counts[event] = (diagnostics.counts[event] || 0) + 1;
        await chrome.storage.local.set({ [DIAGNOSTICS_KEY]: diagnostics });
    } catch (error) {
        console.warn('Fader: no se pudo registrar el evento', error);
    }
}

async function setTabVolume(tabId, value) {
    const data = await chrome.storage.session.get(TAB_VOLUMES_KEY);
    const tabVolumes = data[TAB_VOLUMES_KEY] || {};
    tabVolumes[String(tabId)] = value;
    await chrome.storage.session.set({ [TAB_VOLUMES_KEY]: tabVolumes });
    await chrome.storage.sync.set({ currentVolume: value });
    await chrome.action.setBadgeText({ tabId, text: value === 100 ? '' : `${value}%` });
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#8a4b12' });
}

async function registerSite(origin) {
    if (!origin) return;
    const id = siteScriptId(origin);
    try {
        const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
        if (existing.length) return;
        await chrome.scripting.registerContentScripts([{
            id,
            matches: [`${origin}/*`],
            js: ['content.js'],
            runAt: 'document_idle',
            persistAcrossSessions: true,
            world: 'ISOLATED'
        }]);
    } catch (error) {
        console.warn('Fader: no se pudo registrar el sitio', origin, error);
    }
}

async function unregisterSite(origin) {
    if (!origin) return;
    try {
        await chrome.scripting.unregisterContentScripts({ ids: [siteScriptId(origin)] });
    } catch (error) {
        console.warn('Fader: no se pudo desregistrar el sitio', origin, error);
    }
}

async function restoreSites() {
    try {
        const { sites = {} } = await chrome.storage.sync.get('sites');
        for (const origin of Object.keys(sites)) {
            await registerSite(origin);
        }
    } catch (error) {
        console.warn('Fader: no se pudieron restaurar los sitios', error);
    }
}

/** Nivel inicial para un content script recién cargado (navegación incluida). */
async function getInitialGain(sender) {
    const tabId = sender.tab?.id;
    let gain = 100;

    try {
        const [sessionData, syncData] = await Promise.all([
            chrome.storage.session.get(TAB_VOLUMES_KEY),
            chrome.storage.sync.get(['currentVolume', 'sites'])
        ]);
        const tabVolumes = sessionData[TAB_VOLUMES_KEY] || {};
        const sites = syncData.sites || {};
        const storedTab = tabVolumes[String(tabId)];

        if (Number.isFinite(storedTab)) gain = storedTab;

        try {
            const origin = new URL(sender.tab?.url || '').origin;
            if (Number.isFinite(sites[origin]?.gain)) gain = sites[origin].gain;
        } catch (error) {
            // Sin URL disponible: seguimos con el valor por pestaña.
        }

        if (!Number.isFinite(gain)) gain = Number.isFinite(syncData.currentVolume) ? syncData.currentVolume : 100;
    } catch (error) {
        console.warn('Fader: no se pudo recuperar el nivel inicial', error);
    }

    return { gain };
}

chrome.tabs.onRemoved.addListener((tabId) => {
    removeTabVolume(tabId);
});

chrome.runtime.onMessage.addListener((message, sender) => {
    if (!message || typeof message.type !== 'string') return undefined;

    switch (message.type) {
        case 'fader:track':
            track(message.event);
            return undefined;
        case 'fader:ready':
            return getInitialGain(sender);
        case 'fader:register':
            return registerSite(message.origin);
        case 'fader:unregister':
            return unregisterSite(message.origin);
        default:
            return undefined;
    }
});

chrome.runtime.onInstalled.addListener(() => {
    restoreSites();
});

chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-mute') return;

    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || tab.id === undefined) return;

    try {
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
        });
        const result = await chrome.tabs.sendMessage(tab.id, { type: 'fader:toggle' });
        if (result && Number.isFinite(result.gain)) {
            await setTabVolume(tab.id, result.gain);
            await track('shortcut_used');
        }
    } catch (error) {
        console.warn('Fader: atajo no aplicable en esta pestaña', error);
        await track('shortcut_failed');
    }
});
