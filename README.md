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

Fuentes principales: `index.js` (popup), `content.js` (motor de audio), `background.js` (estado, atajos y sitios), `_locales/` (textos). La ficha y los datos de publicación están en `CHROMEWEBSTORE.md`; los textos listos para pegar en el dashboard, en `store-assets/COPY.md`. Los recursos gráficos se regeneran con `npm run screenshots -- es` y `npm run screenshots -- en`.
