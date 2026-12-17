## Fader — Volume Booster

Extensión de Chrome que ajusta el volumen **de la pestaña actual**, sin tocar el volumen del sistema. Antes se llamaba Volume Amplifier.

### Qué hace

- Sube el audio hasta **600 %** o lo baja hasta **0 %** para silenciar pestañas ruidosas.
- Detecta vídeos y audios que aparecen después de abrir la pestaña (reproductores, sitios dinámicos).
- Avisa cuando un sitio **protege el audio** o cuando el navegador **bloquea la amplificación** por venir de otro dominio, en vez de dejar el sonido en silencio.
- Niveles rápidos (100/150/200/300 %) y atajo `Alt+M` para silenciar/restaurar.
- **Recordar este sitio**: con tu permiso, Fader solicita acceso solo a esa web para aplicar tu nivel automáticamente en cada visita. Sin este permiso la extensión funciona igual, solo en la pestaña abierta.
- Recuerda el último volumen usado y lo muestra en el icono.
- Interfaz en **español e inglés**, temas claro/oscuro, soporte de teclado y lectores de pantalla.

### Cómo usarlo

1. Abre un vídeo o audio en el navegador.
2. Pulsa el icono de Fader.
3. Mueve la barra o elige un nivel rápido. `100 %` es el volumen original.

Si ves *"Este sitio protege el audio"*, el contenido usa DRM y el navegador no permite amplificarlo.

### Desarrollo

```bash
npm test        # manifest, iconos, HTML/CSS, i18n y motor de audio
npm run test:e2e # Chrome real: audio, estados y popup (requiere playwright install chromium)
npm run build   # genera releases/volume-amplifier-v<versión>.zip
```

## Fader Pro (fase 2)

La versión gratuita llega a 300 % y 3 sitios recordados. Fader Pro añade hasta 600 %, limitador con soft clip y ecualizador de 3 bandas; precio previsto $3,99 de pago único.

**Antes de publicar la v2.1.0 hay que configurar el cobro:**

1. Registrar la extensión en [ExtensionPay](https://extensionpay.com) y crear un plan único de $3,99.
2. Sustituir `EXTPAY_ID` en `background.js` por el ID real (el valor de ejemplo `fader-volume-booster` deja la extensión en modo gratuito y sin peticiones de red al servicio de pagos).
3. Si el navegador bloquea la petición, añadir `https://extensionpay.com/*` a `host_permissions` y actualizar la justificación en `CHROMEWEBSTORE.md`.
4. Actualizar la ficha a «Contiene compras en la aplicación» y marcar el dato de correo electrónico recogido por ExtensionPay en el formulario de uso de datos.

`vendor/ExtPay.js` es la librería oficial (LGPL-3.0; licencia en `vendor/LICENSE.ExtPay`), incluida localmente para cumplir la prohibición de código remoto de Manifest V3.

Fuentes principales: `index.js` (popup), `content.js` (motor de audio), `background.js` (estado, atajos, sitios y licencia), `_locales/` (textos). La ficha y los datos de publicación están en `CHROMEWEBSTORE.md`; los textos listos para pegar, en `store-assets/COPY.md`. Los recursos se regeneran con `npm run screenshots -- es|en`.
