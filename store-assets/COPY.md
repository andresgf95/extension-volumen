# Ficha del Chrome Web Store — textos listos para pegar

Posicionamiento: **el booster que no te deja sin sonido**. Beneficio + confianza + claridad. Sin hipérboles («BOOST», «¡magia!», «oye la diferencia») y sin detalles de implementación (APIs, scripts, observadores).

---

## Detalles del producto

**Título del paquete**

```
Fader — Volume Booster
```

**Resumen del paquete** (≤132 caracteres)

```
Sube o baja el volumen de la pestaña actual hasta 600 % y recuerda tu nivel en cada sitio.
```

EN:

```
Turn any Chrome tab up to 600 % or down to mute, and remember your level for each site.
```

**Descripción** (ES — pegar en el campo «Descripción» del idioma español)

```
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
```

EN:

```
Fader adjusts the audio volume of the tab you are viewing, without changing your computer volume.

Boost quiet videos, podcasts or music up to 600 %, or turn down a noisy tab to 0 % to mute it.

Quick levels: 100 %, 150 %, 200 % and 300 %.
Precise slider from 0 % to 600 %.
Alt+M shortcut to mute and restore the tab.
Remembers your level on the sites you choose, with a permission requested for that domain only.
Tells you when a site protects its audio or when the browser blocks amplification, instead of leaving you with silence.
Interface in English and Spanish, light and dark themes, keyboard navigation and screen reader support.

To use it, open a video or audio, click the Fader icon and move the slider or pick a quick level. 100 % is the original volume. “Reset” returns to 100 %.

Fader only acts on the active tab when you click its icon. It does not read page content, track your browsing history or send data to our own servers. You can use it without granting permanent access to any site; the optional permission is only requested if you tap “Remember this site”.

If you find a tab where it does not work, reach us from the support link on this listing.
```

**Categoría**: `Productividad`. Alternativa estratégica: `Accesibilidad` si se decide enfocar la ficha en personas con pérdida auditiva leve (plan de producto). Evitar una categoría genérica.

---

## Privacidad

**Descripción de la finalidad única** (≤1000 caracteres)

```
Ajustar el volumen del audio de la pestaña actual del navegador, incluidos niveles superiores al 100 % y la opción de silenciarla.
```

EN:

```
Adjust the audio volume of the current browser tab, including levels above 100 % and the option to mute it.
```

**Justificación de `activeTab`**

```
Fader solo necesita acceso a la pestaña que estás viendo y únicamente cuando pulsas el icono. Ese acceso temporal le permite ajustar el volumen del audio y el vídeo de esa página. No accede a otras pestañas, no lee el contenido y no actúa en segundo plano.
```

**Justificación de `scripting`**

```
Fader conecta su control de volumen con el audio o vídeo que se reproduce en la pestaña activa cuando mueves la barra o eliges un nivel. El código solo busca elementos multimedia y aplica el volumen elegido; no lee contraseñas, texto de la página ni historial.
```

**Justificación de `storage`**

```
Fader guarda el último nivel de volumen y, solo si tú lo decides, los sitios donde quieres recordarlo, para que la barra mantenga su posición al volver. No guarda datos personales ni un historial de navegación. El nivel se sincroniza con tu cuenta de Google mediante el almacenamiento del navegador.
```

**Justificación de `http://*/*` y `https://*/*` (permisos de host opcionales)**

```
Estos permisos solo se piden al pulsar «Recordar este sitio». Chrome solicita acceso exclusivamente a ese dominio para que Fader aplique tu nivel automáticamente en futuras visitas sin que tengas que abrir la ventana. No se accede a otros sitios y la extensión funciona igual sin concederlos.
```

**Uso de datos**: marcar ☑ **Historial de páginas web** y ☑ **Información de identificación personal** (correo electrónico de Fader Pro). Texto para el formulario: «Solo las direcciones de los sitios que el usuario guarda explícitamente; se sincronizan con su cuenta de Google para aplicar el volumen en futuras visitas. Si compra Fader Pro, ExtensionPay guarda el correo de la licencia en el almacenamiento sincronizado para restaurarla. No se guardan títulos ni horas de visita; la extensión no ve los datos de la tarjeta ni pide la ubicación para impuestos.». Mantener las tres certificaciones marcadas. No marcar salud, finanzas, autenticación, comunicaciones, ubicación, actividad del usuario ni contenido del sitio.

**URL de la política de privacidad** (sustituir la actual de Netlify, que aún dice «Volume Amplifier»):

```
https://andresgf95.github.io/extension-volumen/
```

**URL de la página principal**: `https://github.com/andresgf95/extension-volumen`
**URL de asistencia**: `https://github.com/andresgf95/extension-volumen/issues`
**Contenido para adultos**: No.

---

## Distribución y métricas

- **Pagos**: v2.0.0 se envió como «Por 0 €». Para la **v2.1.0** (Fader Pro) marcar «Contiene compras en la aplicación». El cobro ya está configurado en ExtensionPay con un plan único de **3,99 €** de pago único y Stripe Tax desactivado; el botón «Ver planes» abre esa página. No se pide la ubicación del comprador para calcular impuestos.
- **Visibilidad**: Público.
- **Regiones**: Todas (clave para el plan de localización: es, en y próximos pt-BR/hi/id).
- **Google Analytics**: mantener activado para medir impresiones → instalaciones. Es analítica de la ficha, no de la extensión; no contradice la política de privacidad.

**Instrucciones de prueba para el revisor**

```
1. Instalar la extensión y abrir un vídeo o audio en cualquier pestaña.
2. Pulsar el icono de Fader y mover la barra entre 0 % y 600 %.
3. Comprobar que el nivel se aplica y que el icono muestra el porcentaje.
4. Probar los niveles rápidos, «Restablecer» y el atajo Alt+M.
5. Pulsar «Recordar este sitio»: Chrome debe pedir acceso solo a ese dominio; al volver a abrir el sitio el nivel se reaplica.
6. En una página con audio protegido o servido desde otro dominio, comprobar que aparece el aviso y que el audio original no se silencia.
No se necesita cuenta de usuario ni acceso a servicios de terceros.
```

---

## Recursos gráficos a subir

| Campo del dashboard | Archivo |
|---|---|
| Icono de Chrome Web Store (128×128) | `icons/icon128.png` |
| Capturas localizadas (español) | `store-assets/es/screenshot-1.png` … `4.png` |
| Capturas globales (inglés) | `store-assets/en/screenshot-1.png` … `4.png` |
| Imagen en mosaico promocional pequeña (es) | `store-assets/es/promo-tile.png` |
| Imagen en mosaico promocional pequeña (global/en) | `store-assets/en/promo-tile.png` |
| Recuadro de promoción de marquesina (es) | `store-assets/es/marquee.png` |
| Recuadro de promoción de marquesina (global/en) | `store-assets/en/marquee.png` |
| Vídeos promocionales | Opcional: dejar vacío hasta tener una demo en YouTube |
