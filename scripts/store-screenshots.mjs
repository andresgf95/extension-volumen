/**
 * Genera los screenshots de la ficha con la extensión real cargada en Chromium.
 * Uso: node scripts/store-screenshots.mjs
 * Requiere: npm run test:e2e (instala Chromium) y ImageMagick.
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const locale = process.argv[2] === 'en' ? 'en' : 'es';
const outDir = join(root, 'store-assets', locale);
mkdirSync(outDir, { recursive: true });

const wav = (() => {
    const rate = 8000;
    const samples = 800;
    const buffer = Buffer.alloc(44 + samples * 2);
    buffer.write('RIFF', 0); buffer.writeUInt32LE(buffer.length - 8, 4); buffer.write('WAVE', 8);
    buffer.write('fmt ', 12); buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22); buffer.writeUInt32LE(rate, 24); buffer.writeUInt32LE(rate * 2, 28);
    buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34); buffer.write('data', 36);
    buffer.writeUInt32LE(samples * 2, 40);
    for (let i = 0; i < samples; i += 1) {
        buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12000), 44 + i * 2);
    }
    return buffer;
})();

const demoTitle = locale === 'en' ? 'Example video with quiet audio' : 'Vídeo de ejemplo con volumen bajo';
const demoSubtitle = locale === 'en' ? 'Turn this tab up or down with Fader.' : 'Sube o baja el audio de esta pestaña con Fader.';

const demoHtml = () => `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin:0; background:#0b1020; color:#e8eefc; font-family:Inter,system-ui,sans-serif; }
  header { height:56px; display:flex; align-items:center; gap:12px; padding:0 28px; background:#111a2e; }
  .logo { font-weight:700; letter-spacing:-.02em; }
  .logo span { color:#f97316; }
  .player { width:min(1080px,90vw); margin:36px auto 0; aspect-ratio:16/9; border-radius:14px;
    background:#080d18 url('/poster.png') center/cover; display:grid; place-items:center;
    border:1px solid #2a3854; }
  .play { width:74px; height:74px; border-radius:50%; background:rgba(255,255,255,.92);
    display:grid; place-items:center; color:#0b1020; font-size:30px; padding-left:5px; }
  .info { width:min(1080px,90vw); margin:20px auto; }
  h1 { font-size:22px; margin:0 0 6px; }
  p { margin:0; color:#9fb0cf; font-size:15px; }
</style></head><body>
<header><div class="logo">demo<span>video</span></div></header>
<div class="player"><div class="play">▶</div></div>
<div class="info"><h1>${demoTitle}</h1>
<p>${demoSubtitle}</p></div>
<audio src="/tone.wav" preload="metadata"></audio>
</body></html>`;

const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    response.setHeader('Access-Control-Allow-Origin', '*');
    if (url.pathname === '/tone.wav') {
        response.writeHead(200, { 'Content-Type': 'audio/wav' });
        response.end(wav);
    } else if (url.pathname === '/poster.png') {
        response.writeHead(200, { 'Content-Type': 'image/png' });
        response.end(readFileSync(join(outDir, 'poster.png')));
    } else {
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(demoHtml());
    }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

// Generar el póster del reproductor de ejemplo
execFileSync('magick', ['-size', '1280x720', 'gradient:#0b1020-#1b2a44', join(outDir, 'poster.png')]);

const extensionDir = mkdtempSync(join(tmpdir(), 'fader-shots-'));
for (const file of ['manifest.json', 'index.html', 'styles.css', 'index.js', 'content.js', 'background.js']) {
    cpSync(join(root, file), join(extensionDir, file));
}
cpSync(join(root, 'icons'), join(extensionDir, 'icons'), { recursive: true });
cpSync(join(root, 'vendor'), join(extensionDir, 'vendor'), { recursive: true });
mkdirSync(join(extensionDir, '_locales', locale), { recursive: true });
cpSync(join(root, '_locales', locale), join(extensionDir, '_locales', locale), { recursive: true });
// Evita llamadas de red a ExtensionPay durante la generación de capturas.
const backgroundPath = join(extensionDir, 'background.js');
writeFileSync(backgroundPath, readFileSync(backgroundPath, 'utf8').replace(
    /const EXTPAY_ID = '[^']+';/,
    "const EXTPAY_ID = 'fader-volume-booster';"
));
const manifest = JSON.parse(readFileSync(join(extensionDir, 'manifest.json'), 'utf8'));
manifest.default_locale = locale;
manifest.host_permissions = [`http://127.0.0.1:${port}/*`, `http://localhost:${port}/*`];
writeFileSync(join(extensionDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

const profileDir = mkdtempSync(join(tmpdir(), 'fader-profile-'));
const context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chromium',
    headless: true,
    locale: locale === 'en' ? 'en-US' : 'es-ES',
    viewport: { width: 1280, height: 800 },
    args: [
        `--disable-extensions-except=${extensionDir}`,
        `--load-extension=${extensionDir}`,
        '--no-sandbox',
        '--autoplay-policy=no-user-gesture-required',
        ...(locale === 'en' ? ['--lang=en-US', '--accept-lang=en-US'] : [])
    ]
});

const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const extensionId = worker.url().split('/')[2];

const scenarios = [
    {
        name: 'screenshot-1.png',
        label: 'boost',
        prepare: `
            const s = document.getElementById('volumeSlider');
            s.value = 250; s.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise(r => setTimeout(r, 400));`
    },
    {
        name: 'screenshot-2.png',
        label: 'muted',
        prepare: `
            const s = document.getElementById('volumeSlider');
            s.value = 0; s.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise(r => setTimeout(r, 400));`
    },
    {
        name: 'screenshot-3.png',
        label: 'remembered',
        prepare: `
            const s = document.getElementById('volumeSlider');
            s.value = 180; s.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise(r => setTimeout(r, 400));
            siteConfigured = true; updatePinUI();`
    },
    {
        name: 'screenshot-4.png',
        label: 'blocked',
        crossOrigin: true,
        prepare: `await new Promise(r => setTimeout(r, 200));`
    }
];

try {
    for (const scenario of scenarios) {
        const demo = await context.newPage();
        await demo.goto(`http://127.0.0.1:${port}/${scenario.crossOrigin ? 'cross' : ''}`);
        await demo.waitForSelector('audio', { state: 'attached' });
        if (scenario.crossOrigin) {
            await demo.evaluate(() => {
                const audio = document.querySelector('audio');
                audio.src = `http://localhost:${location.port}/tone.wav`;
                audio.load();
            });
        }

        const popup = await context.newPage();
        await popup.goto(`chrome-extension://${extensionId}/index.html`);
        await demo.bringToFront();
        await popup.evaluate(async () => { await init(); await finishOnboarding(); });
        await popup.evaluate(new Function(`return (async () => { ${scenario.prepare} })()`));

        const bgPath = join(outDir, `raw-${scenario.name}`);
        const popupPath = join(outDir, `popup-${scenario.name}`);
        await demo.screenshot({ path: bgPath });
        await popup.locator('.app').screenshot({ path: popupPath });

        execFileSync('magick', [bgPath, popupPath, '-geometry', '+880+64', '-composite', join(outDir, scenario.name)]);
        console.log(`Generado store-assets/${locale}/${scenario.name}`);
        await popup.close();
        await demo.close();
    }
} finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
    rmSync(extensionDir, { recursive: true, force: true });
    rmSync(profileDir, { recursive: true, force: true });
    for (const scenario of scenarios) {
        rmSync(join(outDir, `raw-${scenario.name}`), { force: true });
        rmSync(join(outDir, `popup-${scenario.name}`), { force: true });
    }
}
