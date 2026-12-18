# Chrome Web Store Listing — Fader — Volume Booster

> Last Updated: 2026-12-17
> Textos listos para pegar: `store-assets/COPY.md`

## Store Listing

**Extension Name** [REQUIRED]

`Fader — Volume Booster` — coincide con `manifest.json`.

**Short Description** [REQUIRED]

`Sube o baja el volumen de la pestaña actual hasta 600 % y recuerda tu nivel en cada sitio.`

EN: `Turn any Chrome tab up to 600 % or down to mute, and remember your level for each site.`

**Detailed Description** [REQUIRED]

Fader ajusta el volumen del audio de la pestaña en la que estás, sin cambiar el volumen de tu ordenador.

Sube vídeos, pódcasts o música que se oyen bajos hasta 600 %, o baja una pestaña ruidosa hasta 0 % para silenciarla.

Niveles rápidos: 100 %, 150 %, 200 % y 300 %.
Barra precisa de 0 % a 600 %.
Atajo Alt+M para silenciar y restaurar la pestaña.
Recuerda tu nivel en los sitios que elijas, con un permiso pedido solo para ese dominio.
Avisa cuando un sitio protege el audio o cuando el navegador bloquea la amplificación, en lugar de dejarte sin sonido.
Interfaz en español e inglés, tema claro y oscuro, navegación por teclado y lectores de pantalla.

Para usarlo, abre un vídeo o audio, pulsa el icono de Fader y mueve la barra o elige un nivel rápido. 100 % es el volumen original. «Restablecer» vuelve al 100 %.

Fader actúa solo sobre la pestaña activa cuando pulsas su icono. No lee el contenido de las páginas, no registra tu historial y no envía datos a servidores propios. Puedes usarlo sin conceder acceso permanente a ningún sitio; el permiso opcional solo se pide si pulsas «Recordar este sitio».

Si encuentras una pestaña donde no funciona, escríbenos desde el enlace de asistencia de la ficha.

Versión EN completa en `store-assets/COPY.md`.

**Category** [REQUIRED]

`Productividad`. Alternativa estratégica: `Accesibilidad` si se decide enfocar la ficha en accesibilidad auditiva.

**Single Purpose** [REQUIRED]

`Ajustar el volumen del audio de la pestaña actual del navegador, incluidos niveles superiores al 100 % y la opción de silenciarla.`

**Primary Language** [REQUIRED]

`Español` (interfaz y ficha también disponibles en inglés).

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Capturas localizadas es | 1280×800 ×4 | ✅ Ready | `store-assets/es/screenshot-1.png` … `4.png` |
| Capturas globales en | 1280×800 ×4 | ✅ Ready | `store-assets/en/screenshot-1.png` … `4.png` |
| Promo tile es | 440×280, 24-bit | ✅ Ready | `store-assets/es/promo-tile.png` |
| Promo tile en | 440×280, 24-bit | ✅ Ready | `store-assets/en/promo-tile.png` |
| Marquesina es | 1400×560, 24-bit | ✅ Ready | `store-assets/es/marquee.png` |
| Marquesina en | 1400×560, 24-bit | ✅ Ready | `store-assets/en/marquee.png` |
| Vídeos promocionales | — | ⬜ Opcional | Dejar vacío hasta tener demo en YouTube |

Generados con `npm run screenshots` (extensión real en Chromium). **Sustituir** el icono morado y las capturas antiguas que aún están en el dashboard.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `activeTab` | permissions | Fader solo necesita acceso a la pestaña que estás viendo y únicamente cuando pulsas el icono. Ese acceso temporal le permite ajustar el volumen del audio y el vídeo de esa página. No accede a otras pestañas, no lee el contenido y no actúa en segundo plano. |
| `scripting` | permissions | Fader conecta su control de volumen con el audio o vídeo que se reproduce en la pestaña activa cuando mueves la barra o eliges un nivel. El código solo busca elementos multimedia y aplica el volumen elegido; no lee contraseñas, texto de la página ni historial. |
| `storage` | permissions | Fader guarda el último nivel de volumen y, solo si tú lo decides, los sitios donde quieres recordarlo, para que la barra mantenga su posición al volver. No guarda datos personales ni un historial de navegación. El nivel se sincroniza con tu cuenta de Google mediante el almacenamiento del navegador. |
| `http://*/*`, `https://*/*` | optional_host_permissions | Estos permisos solo se piden al pulsar «Recordar este sitio». Chrome solicita acceso exclusivamente a ese dominio para que Fader aplique tu nivel automáticamente en futuras visitas sin que tengas que abrir la ventana. No se accede a otros sitios y la extensión funciona igual sin concederlos. |

No se solicita el permiso `tabs`. El atajo Alt+M actúa únicamente sobre la pestaña activa.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Guarda preferencias de volumen, sitios recordados si el usuario lo pide y, solo si compra Fader Pro, el correo asociado a la licencia.

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Web history | Solo sitios guardados explícitamente | Sí, `chrome.storage.sync` | Aplicar el volumen elegido en futuras visitas | No |
| User preferences | Nivel de volumen | Sí, `chrome.storage.sync` | Recuperar el nivel en cada sitio y dispositivo | No |
| User activity | Contadores locales (aperturas/fallos) | No | Medir fiabilidad; permanecen en el dispositivo | No |
| Website content | No | No | — | No |
| Personal information (email) | Solo si se compra Fader Pro | Sí, `chrome.storage.sync` y el pago en ExtensionPay/Stripe | Activar y restaurar la licencia Pro | Sí, con ExtensionPay/Stripe para procesar la compra |
| Health / Financial / Auth / Communications / Location | No | No | — | No |

En el formulario CWS: marcar «Historial de páginas web» e **«Información de identificación personal» (correo electrónico)**, y mantener las tres certificaciones. No marcar «Actividad del usuario», «Contenido del sitio web», «Salud», «Datos financieros», «Autenticación», «Comunicaciones» ni «Ubicación». La extensión no ve los datos de la tarjeta: los gestiona Stripe. Stripe Tax está desactivado, así que no se pide la ubicación para impuestos.

### Data Use Certification

- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]

`https://andresgf95.github.io/extension-volumen/`

Contenido en `docs/index.html`, verificado HTTP 200 con Pages activo desde `/docs`. Sustituida la antigua URL de Netlify; la página nueva ya no dice «Volume Amplifier» e incluye sitios recordados, sincronización y Fader Pro.

## Distribution

**Payments**: v2.0.0 se envió como `Por 0 €`. Para **v2.1.0** (Fader Pro) marcar `Contiene compras en la aplicación`. El cobro ya está configurado: `EXTPAY_ID` apunta a la extensión registrada, con un plan único de **3,99 €** (pago único). Stripe Tax está desactivado: no se pide la ubicación del comprador para calcular impuestos. No se usan los pagos de Chrome Web Store; la compra se hace en ExtensionPay/Stripe.
**Visibility**: Público.
**Regions**: Todas.

**Analytics**: mantener GA4 activado (métricas de la ficha: impresiones → instalaciones). No es analítica dentro de la extensión.

## Developer Info

**Publisher Name** [REQUIRED] — `Andrés González`

**Contact Email** [REQUIRED] — `agonzalez.develop@gmail.com`

**Homepage URL** — `https://github.com/andresgf95/extension-volumen`

**Support URL** — `https://github.com/andresgf95/extension-volumen/issues`

**Adult content** — No.

## Test Instructions

```
1. Instalar la extensión y abrir un vídeo o audio en cualquier pestaña.
2. Pulsar el icono de Fader y mover la barra entre 0 % y 600 %.
3. Comprobar que el nivel se aplica y que el icono muestra el porcentaje.
4. Probar los niveles rápidos, «Restablecer» y el atajo Alt+M.
5. Pulsar «Recordar este sitio»: Chrome debe pedir acceso solo a ese dominio; al volver a abrir el sitio el nivel se reaplica.
6. En una página con audio protegido o servido desde otro dominio, comprobar que aparece el aviso y que el audio original no se silencia.
7. Opcional (Fader Pro): pulsar «Ver planes» debe abrir la página de ExtensionPay con el plan de 3,99 €. Solo en modo test de ExtensionPay, introducir la contraseña de la cuenta y pagar con una tarjeta de prueba de Stripe; al volver a abrir el popup debe mostrar «Fader Pro activo».

Las funciones gratuitas no necesitan cuenta ni acceso a servicios de terceros.
```

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 2.1.0 | 2026-12-17 | Fader Pro: limitador con soft clip, ecualizador de 3 bandas, hasta 600 % y sitios ilimitados para licenciados; gratuito limitado a 300 % y 3 sitios; licencias ExtensionPay con plan único de 3,99 €. | Lista para enviar |
| 2.0.0 | 2026-12-17 | Rebranding a Fader; iconos nuevos; interfaz es/en; niveles rápidos; onboarding; volumen por sitio con permiso opcional; ficha y assets optimizados. | Draft |
| 1.2.0 | 2026-12-17 | Interfaz rediseñada, rango 0–600 %, avisos de audio bloqueado, atajo Alt+M. | Draft (no enviada) |
| 1.1.0 | 2026-04-14 | Persistencia por pestaña y limpieza al cerrar. | Published |

## Review Notes

### Validación en sitios reales

| Sitio | Resultado |
|---|---|
| `youtube.com/watch?v=...` | OK: conecta el vídeo, estado `ready`, `AudioContext` en `running`. |
| `youtube.com` portada | Sin vídeo en reproducción: «Esperando audio». Correcto. |
| `open.spotify.com` / `netflix.com` | Sin elementos de audio sin sesión. Pendiente de prueba manual con reproducción y sesión iniciada: verificar que aparece «Este sitio protege el audio». |

### Dependencia de pagos (v2.1.0)

- El cobro está configurado con ExtensionPay: ID real en `background.js`, plan único de 3,99 € y Stripe con cargos activados. La extensión no procesa tarjetas: solo consulta el estado de licencia y abre la página de pago.
- En el formulario de uso de datos marcar **Información de identificación personal** (correo electrónico). La librería ExtPay guarda el correo y el estado de licencia en `chrome.storage.sync`; la política de privacidad lo explica.
- Stripe Tax NO está activado: la extensión no pide la ubicación del comprador ni calcula impuestos. Stripe recoge el correo y los datos de pago necesarios para la compra; la extensión no tiene acceso a los datos de la tarjeta.
- No se solicitan permisos nuevos: ExtPay solo necesita `storage` y la API permite CORS. No hay `host_permissions` obligatorios.

### Known Issues / Limitations

- El audio con DRM no se puede amplificar; la extensión lo comunica.
- Los recursos servidos desde otro dominio sin CORS no se pueden amplificar; se comunica y se deja el audio original.
- El ajuste afecta a la pestaña, no al volumen global.
- Por encima de 300 % puede haber distorsión; se indica en la interfaz.
- «Recordar este sitio» es opcional; sin él el volumen se aplica solo mientras la pestaña esté abierta.

### Rejection History

_Ninguna registrada._
