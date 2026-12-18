/**
 * E2E del motor de audio con Chromium real.
 * Usa una copia del extension con host_permissions solo para el servidor local:
 * así podemos inyectar sin gesto de usuario durante el test. El manifest de
 * producción NO se modifica.
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function wavBuffer() {
    const rate = 8000;
    const samples = 800;
    const bytes = 44 + samples * 2;
    const buffer = Buffer.alloc(bytes);
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(bytes - 8, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(rate, 24);
    buffer.writeUInt32LE(rate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(samples * 2, 40);
    for (let i = 0; i < samples; i += 1) {
        buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12000), 44 + i * 2);
    }
    return buffer;
}

const tone = wavBuffer();

const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    response.setHeader('Access-Control-Allow-Origin', '*');

    if (url.pathname === '/tone.wav') {
        response.writeHead(200, { 'Content-Type': 'audio/wav' });
        response.end(tone);
        return;
    }

    if (url.pathname === '/cross') {
        const other = `http://localhost:${server.address().port}/tone.wav`;
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(`<!doctype html><html><body><audio src="${other}" autoplay></audio></body></html>`);
        return;
    }

    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end('<!doctype html><html><body><audio src="/tone.wav" autoplay></audio></body></html>');
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const extensionDir = mkdtempSync(join(tmpdir(), 'va-extension-'));
for (const file of ['manifest.json', 'index.html', 'styles.css', 'index.js', 'content.js', 'background.js']) {
    cpSync(join(root, file), join(extensionDir, file));
}
cpSync(join(root, 'icons'), join(extensionDir, 'icons'), { recursive: true });
cpSync(join(root, '_locales'), join(extensionDir, '_locales'), { recursive: true });
cpSync(join(root, 'vendor'), join(extensionDir, 'vendor'), { recursive: true });

// Los tests siempre en modo gratuito y sin red: se sustituye el ID real por el
// valor de ejemplo, que desactiva ExtPay en el service worker.
const testBackground = readFileSync(join(extensionDir, 'background.js'), 'utf8').replace(
    /const EXTPAY_ID = '[^']+';/,
    "const EXTPAY_ID = 'fader-volume-booster';"
);
writeFileSync(join(extensionDir, 'background.js'), testBackground);

const original = JSON.parse(readFileSync(join(extensionDir, 'manifest.json'), 'utf8'));
original.host_permissions = [`http://127.0.0.1:${port}/*`, `http://localhost:${port}/*`];
writeFileSync(join(extensionDir, 'manifest.json'), JSON.stringify(original, null, 2));

const profileDir = mkdtempSync(join(tmpdir(), 'va-profile-'));
const context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
    args: [
        `--disable-extensions-except=${extensionDir}`,
        `--load-extension=${extensionDir}`,
        '--no-sandbox',
        '--autoplay-policy=no-user-gesture-required'
    ]
});
const failures = [];
const check = (condition, message) => {
    if (condition) console.log(`  ok  ${message}`);
    else {
        failures.push(message);
        console.error(`  FAIL  ${message}`);
    }
};

try {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    const extensionId = worker.url().split('/')[2];
    console.log(`Extensión de test: ${extensionId}`);

    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForSelector('audio', { state: 'attached' });

    const result = await worker.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
        });
        const initial = await chrome.tabs.sendMessage(tab.id, { type: 'fader:get' });
        const boosted = await chrome.tabs.sendMessage(tab.id, { type: 'fader:set', value: 250 });
        const lowered = await chrome.tabs.sendMessage(tab.id, { type: 'fader:set', value: 40 });
        const muted = await chrome.tabs.sendMessage(tab.id, { type: 'fader:toggle' });
        const restored = await chrome.tabs.sendMessage(tab.id, { type: 'fader:toggle' });
        const proOn = await chrome.tabs.sendMessage(tab.id, {
            type: 'fader:setSettings',
            settings: { gain: 180, limiter: true, eq: { low: 6, mid: 0, high: -3 } }
        });
        const proOff = await chrome.tabs.sendMessage(tab.id, {
            type: 'fader:setSettings',
            settings: { gain: 180, limiter: false, eq: { low: 0, mid: 0, high: 0 } }
        });
        return { tabUrl: tab.url, initial, boosted, lowered, muted, restored, proOn, proOff };
    });

    console.log('Estado:', JSON.stringify(result, null, 2));
    check(result.tabUrl?.startsWith('http://127.0.0.1'), 'la pestaña activa es la página de prueba');
    check(result.initial.state === 'ready', 'detecta el audio y queda en estado ready');
    check(result.initial.mediaCount === 1, 'conecta exactamente un elemento de audio');
    check(result.boosted.settings.gain === 250 && result.boosted.state === 'ready', 'aplica 250 % sin perder el estado');
    check(result.lowered.settings.gain === 40, 'permite bajar el volumen por debajo de 100 %');
    check(result.muted.settings.gain === 0, 'el atajo de silencio lleva el volumen a 0 %');
    check(result.restored.settings.gain === 40, 'el atajo restaura el volumen anterior');
    check(
        result.proOn.settings.limiter === true && result.proOn.limiterActive === true
            && result.proOn.settings.eq.low === 6 && result.proOn.settings.eq.high === -3,
        'activa limitador y ecualizador con los valores pedidos'
    );
    check(
        result.proOff.settings.limiter === false && result.proOff.limiterActive === false
            && result.proOff.settings.eq.low === 0,
        'desactiva el limitador y restablece el ecualizador'
    );

    const blockedPage = await context.newPage();
    await blockedPage.goto(`http://127.0.0.1:${port}/cross`);
    await blockedPage.waitForSelector('audio', { state: 'attached' });

    const blocked = await worker.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        const status = await chrome.tabs.sendMessage(tab.id, { type: 'fader:get' });
        return { tabUrl: tab.url, status };
    });

    console.log('Estado cross-origin:', JSON.stringify(blocked, null, 2));
    check(blocked.tabUrl?.startsWith('http://127.0.0.1'), 'la pestaña cross-origin está activa');
    check(blocked.status.reasons.cors >= 1, 'detecta audio cross-origin sin CORS');
    check(blocked.status.state === 'blocked', 'informa del bloqueo en vez de dejar silencio');

    await worker.evaluate(async () => {
        await chrome.storage.session.set({ tabVolumes: {} });
        await chrome.storage.sync.set({
            currentVolume: 600,
            settings: { gain: 600, limiter: true, eq: { low: 6, mid: -3, high: 5 } }
        });
    });

    const gatePage = await context.newPage();
    await gatePage.goto(`http://127.0.0.1:${port}/`);
    await gatePage.waitForSelector('audio', { state: 'attached' });
    const freeGate = await worker.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        let status;
        for (let attempt = 0; attempt < 40; attempt += 1) {
            status = await chrome.tabs.sendMessage(tab.id, { type: 'fader:get' });
            if (status.settings.gain !== 100) break;
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return status;
    });

    check(freeGate.settings.gain === 300, 'limita a 300 % el volumen inicial sin licencia Pro');
    check(
        freeGate.settings.limiter === false
            && freeGate.settings.eq.low === 0
            && freeGate.settings.eq.mid === 0
            && freeGate.settings.eq.high === 0,
        'descarta limitador y ecualizador sin licencia Pro'
    );

    const popup = await context.newPage();
    const errors = [];
    popup.on('pageerror', (error) => errors.push(error.message));
    await popup.goto(`chrome-extension://${extensionId}/index.html`);
    check(await popup.locator('#volumeSlider').getAttribute('max') === '600', 'el popup ofrece hasta 600 %');
    check(await popup.locator('#volumeSlider').getAttribute('min') === '0', 'el popup permite bajar a 0 %');
    check(await popup.locator('.preset').count() === 4, 'hay cuatro niveles rápidos');
    check(await popup.locator('#pinButton').count() === 1, 'está el botón de recordar sitio');
    check(
        await popup.locator('label[for="volumeSlider"]').textContent() === 'Volumen de la pestaña',
        'el popup usa el locale español por defecto'
    );
    check(errors.length === 0, `el popup no lanza errores (${errors.join(', ')})`);
} finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
    rmSync(extensionDir, { recursive: true, force: true });
    rmSync(profileDir, { recursive: true, force: true });
}

if (failures.length) {
    console.error(`\nE2E fallido: ${failures.length} comprobación(es)`);
    process.exit(1);
}
console.log('\nE2E OK: motor de audio, estados y popup.');
