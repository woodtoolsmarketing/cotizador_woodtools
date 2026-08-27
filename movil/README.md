# Cotizaciones WoodTools — versión para celular

App de Android (y iOS) armada con Expo. Es **el mismo formulario** que la web y que
la aplicación de escritorio: no hay una segunda versión del código.

## Cómo funciona

La pantalla es un WebView que muestra la app web del directorio de arriba
(`index.html`, `css/`, `js/`). El script `scripts/empaquetar_web.js` toma todos
esos archivos y los une en un único HTML autocontenido (`web-empaquetada.js`, unos
1,1 MB): el CSS embebido, las seis librerías y scripts embebidos, y los logos
puestos en base64 reusando los que ya existían para el PDF.

La ventaja es que **la lógica vive en un solo lugar**. Si cambia el cálculo del
IVA, el descuento o el formato del PDF, se toca `js/app.js` una vez y cambia en la
web, en la PC y en el celular. No hay forma de que las tres versiones queden
diciendo números distintos.

Lo único que existe solo acá es el manejo del PDF (`scripts/puente_pdf.js`). El
formulario lo arma con jsPDF y llama a `doc.save()`, que en un navegador dispara
una descarga; en un celular no hay descargas. Ese `save()` está interceptado: manda
el PDF en base64 a la app, que lo guarda y abre el menú de compartir de Android
(guardar en Archivos, mandarlo por WhatsApp, por mail, etc.).

> Detalle para el que toque esto: jsPDF le asigna `save()` a **cada documento**
> como propiedad propia, así que parchear `jsPDF.prototype.save` no sirve — hay que
> envolver el constructor. Está explicado en `scripts/puente_pdf.js`.

## Estructura

```
App.js                      Pantalla: el WebView y el guardado del PDF
scripts/empaquetar_web.js   Arma web-empaquetada.js desde la app web de arriba
scripts/puente_pdf.js       Intercepta doc.save() y manda el PDF a la app
web-empaquetada.js          GENERADO - no editar a mano
app.json                    Nombre, ícono, package de Android
eas.json                    Perfiles de compilación en la nube
```

## Probarlo antes de compilar

```
npm install          (la primera vez)
npm start
```

Se abre un QR: con la app **Expo Go** del celular (Play Store) se escanea y la app
corre al instante, sin instalar nada. `npm start` regenera el empaquetado solo.

## Compilar el APK con EAS

EAS compila en los servidores de Expo, así que no hace falta instalar Android
Studio ni el SDK de Android en la PC.

Una sola vez:

```
npx eas-cli login
```

Requiere una cuenta de Expo (gratuita, se crea en expo.dev). El plan gratuito
alcanza para compilar de vez en cuando; si se compila seguido, hay cola de espera.

Después, cada vez que se quiera un APK nuevo:

```bash
npm run apk
```

Eso regenera el empaquetado, sube el proyecto a EAS y devuelve un link para bajar
el `.apk`. Se instala en el celular con doble toque (hay que permitir "instalar
apps de origen desconocido" la primera vez, igual que el aviso de SmartScreen en
Windows).

Para subirlo a Google Play en vez de repartir el APK a mano: `npm run playstore`,
que genera un `.aab`. Eso además requiere una cuenta de desarrollador de Google
Play (pago único de US$ 25).

Para iPhone hace falta una cuenta de Apple Developer (US$ 99 por año). La
configuración ya está puesta en `app.json` y `eas.json`; el comando sería
`npx eas-cli build --platform ios --profile preview`.

## Al cambiar la app web

`web-empaquetada.js` está versionado en git porque EAS compila lo que está
commiteado. Después de tocar `index.html`, `css/styles.css` o cualquier cosa de
`js/`, hay que regenerarlo y commitearlo:

```bash
npm run empaquetar
```

Los comandos `npm start`, `npm run apk` y `npm run playstore` ya lo hacen solos; el
único caso a mano es si se compila con `npx eas-cli build` directamente.
