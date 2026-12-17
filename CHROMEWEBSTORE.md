# Chrome Web Store Listing — Fader — Volume Booster

> Last Updated: 2026-12-17

## Store Listing

**Extension Name** [REQUIRED]

`Fader — Volume Booster` — coincide con `manifest.json`.

**Short Description** [REQUIRED]

`Sube o baja el volumen de la pestaña actual y recuerda tu nivel en cada sitio.`

**Detailed Description** [REQUIRED]

Ajusta el volumen del audio de la pestaña en la que estás, sin cambiar el volumen de tu ordenador.

Sube un vídeo, podcast o canción que se oye bajo hasta 600 %, o baja hasta 0 % para silenciar una pestaña ruidosa. Elige un nivel rápido, mueve la barra y pulsa «Restablecer» para volver al 100 %. Puedes silenciar y restaurar con Alt+M.

Si quieres que el nivel se aplique automáticamente al volver a un sitio, pulsa «Recordar este sitio». Fader pedirá acceso solo a esa web, nunca a todas. Sin este permiso la extensión funciona igual mientras la pestaña está abierta.

Cuando un sitio protege su audio o el navegador bloquea la amplificación, Fader lo indica en lugar de dejar el sonido en silencio.

No lee el contenido de tus páginas, no registra lo que visitas y no envía información personal a servidores propios. Está disponible en español e inglés.

¿Encuentras un sitio donde no funciona? Ábrelo desde el enlace de asistencia de la ficha.

**Category** [REQUIRED]

`Productivity`

**Single Purpose** [REQUIRED]

`Adjust the audio volume of the current browser tab.`

**Primary Language** [REQUIRED]

`Español` (interfaz también disponible en inglés según el idioma del navegador).

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Icono 16 / 32 / 48 | 16/32/48 PNG | ✅ Ready | `icons/icon16.png`, `icon32.png`, `icon48.png` |
| Screenshot 1 | 1280×800 | ✅ Ready | `store-assets/screenshot-1.png` — amplificación a 250 % y niveles rápidos |
| Screenshot 2 | 1280×800 | ✅ Ready | `store-assets/screenshot-2.png` — pestaña silenciada a 0 % |
| Screenshot 3 | 1280×800 | ✅ Ready | `store-assets/screenshot-3.png` — sitio recordado |
| Screenshot 4 | 1280×800 | ✅ Ready | `store-assets/screenshot-4.png` — aviso de audio bloqueado |
| Small Promo Tile | 440×280 | ✅ Ready | `store-assets/promo-tile.png` |

### Screenshot Notes

Generadas con la extensión real cargada en Chromium mediante `node scripts/store-screenshots.mjs`. Muestran el popup de Fader sobre una página de vídeo de ejemplo, con el estado real del motor de audio en cada caso.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `activeTab` | permissions | Al pulsar el icono, Fader ajusta el sonido de la pestaña que el usuario está viendo. El acceso es temporal, se limita a esa pestaña y no genera aviso en la instalación. |
| `scripting` | permissions | Conecta el control de volumen con los elementos de audio y vídeo de esa pestaña, y detecta los que aparecen después de cargar la página. |
| `storage` | permissions | Guarda el nivel de volumen, los sitios que el usuario decide recordar y los contadores locales de fiabilidad. |
| `http://*/*`, `https://*/*` | optional_host_permissions | Solo se solicitan cuando el usuario pulsa «Recordar este sitio». Chrome pide acceso exclusivamente al dominio elegido, nunca a todos a la vez. Sin este permiso la extensión sigue funcionando en la pestaña activa. |

No se solicita el permiso `tabs`. El atajo Alt+M actúa únicamente sobre la pestaña activa.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Guarda preferencias de volumen y, solo si el usuario lo pide, las direcciones de los sitios recordados.

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| User preferences | Nivel de volumen y sitios recordados | Sí, vía `chrome.storage.sync` | Recuperar el nivel en cada sitio y en los dispositivos donde el usuario inicie sesión | No |
| User activity | Contadores locales de eventos (aperturas, fallos), sin identificar | No | Medir fiabilidad; permanecen en el dispositivo | No |
| Web history | Solo los sitios que el usuario guarda explícitamente | Sí, vía `chrome.storage.sync` | Aplicar el volumen elegido en futuras visitas | No |
| Website content | No | No | — | No |
| Personally identifiable info | No | No | — | No |

No hay servicios de analítica ni tráfico de red desde la extensión. `chrome.storage.sync` sincroniza datos a través de la cuenta de Google del usuario, por lo que debe declararse como transmisión fuera del dispositivo.

### Data Use Certification

- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]

`https://andresgf95.github.io/extension-volumen/`

Contenido en `docs/index.html`. Coincide con la declaración de esta ficha. Verificar que la URL responda antes de enviar (depende de que GitHub Pages esté activado en el repo).

## Distribution

**Visibility**: Public (actualización de una ficha existente)
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED] — `Andrés González` (usuario `andresgf95` en GitHub)

**Contact Email** [REQUIRED] — `agonzalez.develop@gmail.com` (autor de los commits del repo)

**Support URL / Email** [RECOMMENDED] — `https://github.com/andresgf95/extension-volumen/issues`

**Homepage URL** [RECOMMENDED] — `https://github.com/andresgf95/extension-volumen`

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 2.0.0 | 2026-12-17 | Rebranding a Fader; iconos nuevos; interfaz en español e inglés; niveles rápidos; onboarding de 3 pasos; volumen recordado por sitio con permiso opcional; content script persistente por sitio. | Draft |
| 1.2.0 | 2026-12-17 | Interfaz rediseñada con temas claro/oscuro; rango 0–600 %; avisos de audio protegido/bloqueado; atajo Alt+M; contadores locales. | Draft (generada, no enviada) |
| 1.1.0 | 2026-04-14 | Persistencia por pestaña y limpieza al cerrar. | Published |

## Review Notes

### Known Issues / Limitations

- El audio con DRM (Netflix, Spotify u otros servicios protegidos) no se puede amplificar; la extensión lo comunica.
- Los recursos alojados en otro dominio sin autorización de origen cruzado no se pueden amplificar; la extensión lo comunica y deja el audio original intacto.
- El ajuste afecta a la pestaña, no al volumen global del sistema.
- Por encima de 300 % puede aparecer distorsión; se indica en la interfaz.
- «Recordar este sitio» es opcional; sin él el volumen se aplica solo mientras la pestaña esté abierta.

### Validación en sitios reales

Comprobación automática con Chromium y la extensión cargada (`npm run test:sites`), sin iniciar sesión:

| Sitio | Resultado |
|---|---|
| `youtube.com/watch?v=...` | **OK.** Conecta el `<video>`, estado `ready`, `AudioContext` en `running`. El boost funciona en el caso de uso principal. |
| `youtube.com` (portada) | Sin vídeo en reproducción: estado «Esperando audio en esta pestaña». Correcto. |
| `open.spotify.com` (portada) | Sin elementos de audio sin sesión iniciada. Requiere prueba manual con reproducción. |
| `netflix.com` (portada) | Sin elementos de audio sin sesión iniciada. Requiere prueba manual con reproducción. |

Para la validación manual con sesión: reproducir contenido en Spotify y Netflix y comprobar que Fader muestra «Este sitio protege el audio» en lugar de silenciar la pestaña.

### Rejection History

_Ninguna registrada._
