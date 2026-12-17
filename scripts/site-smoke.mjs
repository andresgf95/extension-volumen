/** Comprobación del motor en sitios reales. Solo lectura; no inicia sesión. */
import { chromium } from 'playwright';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const extensionDir = mkdtempSync(join(tmpdir(), 'fader-sites-'));
for (const file of ['manifest.json', 'index.html', 'styles.css', 'index.js', 'content.js', 'background.js']) {
    cpSync(join(root, file), join(extensionDir, file));
}
cpSync(join(root, 'icons'), join(extensionDir, 'icons'), { recursive: true });
cpSync(join(root, '_locales'), join(extensionDir, '_locales'), { recursive: true });
const manifest = JSON.parse(readFileSync(join(extensionDir, 'manifest.json'), 'utf8'));
manifest.host_permissions = [
    '*://*.youtube.com/*', '*://*.googlevideo.com/*',
    '*://*.spotify.com/*', '*://*.netflix.com/*'
];
writeFileSync(join(extensionDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

const profileDir = mkdtempSync(join(tmpdir(), 'fader-sites-profile-'));
const context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1360, height: 900 },
    args: [`--disable-extensions-except=${extensionDir}`, `--load-extension=${extensionDir}`, '--no-sandbox']
});

const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const results = [];

try {
    for (const url of [
        'https://www.youtube.com/watch?v=jNQXAC9IVRw',
        'https://www.youtube.com/',
        'https://open.spotify.com/',
        'https://www.netflix.com/'
    ]) {
        const page = await context.newPage();
        let row = { url, ok: false };
        try {
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
            await page.waitForTimeout(4000);
            row.title = await page.title();
            row.mediaElements = await page.locator('audio, video').count();
            const status = await worker.evaluate(async () => {
                const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
                await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
                return chrome.tabs.sendMessage(tab.id, { type: 'fader:get' });
            });
            row.status = status;
            row.ok = true;
        } catch (error) {
            row.error = error.message.slice(0, 160);
        }
        results.push(row);
        await page.close();
    }
} finally {
    await context.close();
    await new Promise((r) => setTimeout(r, 100));
    rmSync(extensionDir, { recursive: true, force: true });
    rmSync(profileDir, { recursive: true, force: true });
}

console.log(JSON.stringify(results, null, 2));
