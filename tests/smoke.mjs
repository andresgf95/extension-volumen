import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const failures = [];

function check(condition, message) {
    if (!condition) failures.push(message);
}

const manifest = JSON.parse(read('manifest.json'));
check(manifest.manifest_version === 3, 'manifest_version debe ser 3');
check(manifest.name === 'Fader — Volume Booster', 'El nombre debe ser Fader — Volume Booster');
check(manifest.version === '2.1.0', 'La versión debe ser 2.1.0');
check(manifest.default_locale === 'es', 'Falta default_locale');
check(
    manifest.permissions?.includes('activeTab') && manifest.permissions?.includes('scripting'),
    'Faltan permisos activeTab/scripting'
);
check(!('host_permissions' in manifest), 'No se han añadido host_permissions obligatorios');
check(
    manifest.optional_host_permissions?.length > 0,
    'Faltan optional_host_permissions para recordar sitios'
);
check(manifest.description.length <= 132, 'La descripción supera 132 caracteres');

for (const path of Object.values(manifest.icons || {})) {
    check(existsSync(join(root, path)), `Falta el icono: ${path}`);
}
for (const path of Object.values(manifest.action?.default_icon || {})) {
    check(existsSync(join(root, path)), `Falta el icono de acción: ${path}`);
}
check(existsSync(join(root, 'vendor/ExtPay.js')), 'Falta la librería local de ExtensionPay');
check(existsSync(join(root, 'vendor/LICENSE.ExtPay')), 'Falta la licencia de ExtensionPay');

const html = read('index.html');
const css = read('styles.css');
const popupJs = read('index.js');
const backgroundJs = read('background.js');
const contentJs = read('content.js');

check(!/<script(?![^>]*\bsrc=)/i.test(html), 'Hay scripts inline en el popup (CSP lo bloquea)');
check(!/\son(click|change|input)=/i.test(html), 'Hay manejadores inline en el popup');
check(html.includes('name="color-scheme"'), 'Falta declarar color-scheme');
check(html.includes('role="status"'), 'Falta la región de estado aria-live');
check(html.includes('aria-pressed="false"'), 'Falta el estado accesible del botón de sitio');

const classes = [...html.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/));
for (const className of new Set(classes)) {
    check(css.includes(`.${className}`), `La clase "${className}" del HTML no existe en CSS`);
}

for (const id of ['volumeSlider', 'volumeOutput', 'resetButton', 'statusMessage', 'pinButton', 'onboarding']) {
    check(html.includes(`id="${id}"`), `Falta el elemento #${id}`);
    check(popupJs.includes(id), `index.js no usa #${id}`);
}

check(popupJs.includes("files: ['content.js']"), 'El popup no inyecta content.js');
check(backgroundJs.includes("files: ['content.js']"), 'El service worker no inyecta content.js');
check(popupJs.includes('chrome.permissions.request'), 'Falta el permiso opcional por sitio');
check(backgroundJs.includes('registerContentScripts'), 'Falta el registro persistente por sitio');
check(backgroundJs.includes("'fader:ready'"), 'Falta el handshake de nivel inicial');
check(contentJs.includes('createMediaElementSource'), 'El motor no conecta el audio');
check(contentJs.includes("return 'cors'"), 'Falta la detección de audio cross-origin');
check(contentJs.includes("return 'drm'"), 'Falta la detección de audio protegido');
check(contentJs.includes('MutationObserver'), 'Falta la detección de media nueva');
check(contentJs.includes('audioContext.resume()'), 'Falta reanudar el AudioContext');
check(contentJs.includes('createDynamicsCompressor'), 'Falta el limitador');
check(contentJs.includes('createBiquadFilter'), 'Falta el ecualizador');
check(contentJs.includes('createWaveShaper'), 'Falta el soft clip');
check(popupJs.includes('fader:refreshLicense'), 'El popup no refresca la licencia al abrirse');
check(html.includes('role="switch"'), 'Falta el interruptor accesible del limitador');
check(backgroundJs.includes('importScripts(\'vendor/ExtPay.js\')'), 'El service worker no carga ExtPay');
check(
    /const EXTPAY_ID = 'httpschromewebstore[^']+';/.test(backgroundJs),
    'Falta el ID real de ExtensionPay en background.js'
);
check(backgroundJs.includes('FREE_MAX_GAIN'), 'Falta el límite gratuito en el service worker');
check(backgroundJs.includes('lastKnownPro'), 'No se conserva la última licencia conocida');

const es = JSON.parse(read('_locales/es/messages.json'));
const en = JSON.parse(read('_locales/en/messages.json'));
const esKeys = Object.keys(es);
const enKeys = Object.keys(en);
check(
    esKeys.length === enKeys.length && esKeys.every((key) => enKeys.includes(key)),
    'Los locales es/en no tienen las mismas claves'
);
check(es.proPrice.message.includes('€'), 'El precio en español debe estar en euros');
check(en.proPrice.message.includes('€'), 'El precio en inglés debe estar en euros');

const usedKeys = new Set([
    ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map((match) => match[1]),
    ...[...popupJs.matchAll(/\bt\('([^']+)'/g)].map((match) => match[1])
]);
for (const key of usedKeys) {
    check(esKeys.includes(key), `Falta la clave "${key}" en el locale es`);
    check(enKeys.includes(key), `Falta la clave "${key}" en el locale en`);
}
for (const step of [1, 2, 3]) {
    check(esKeys.includes(`onbTitle${step}`), `Falta onbTitle${step} en es`);
    check(enKeys.includes(`onbTitle${step}`), `Falta onbTitle${step} en en`);
}

for (const file of ['index.js', 'content.js', 'background.js']) {
    check(!/\.then\s*\(/.test(read(file)), `${file} usa .then(); usar async/await`);
}

if (failures.length) {
    console.error(`Smoketest fallido (${failures.length}):`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
}

console.log('Smoketest OK: manifest, iconos, HTML/CSS, i18n y motor de audio coherentes.');
