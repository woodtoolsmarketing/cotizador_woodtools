# Sistema de Cotización — WoodTools

Formulario que replica el talonario de cotización de Wood Tools S.R.L. y genera el PDF listo para enviar al cliente. Funciona como página web o como aplicación de escritorio instalable.

## Cómo usarlo

1. Abrir la aplicación **Cotizaciones WoodTools** (o `index.html` en el navegador: doble clic alcanza, no necesita servidor).
2. Completar los datos. Los datos del cliente (Señor/es, At. Sr., Domicilio, País, Localidad, I.V.A., C.U.I.T.) son opcionales. Los campos con asterisco rojo (*) — los del pie (Plazo de Entrega, Vigencia, Condiciones de Pago, Flete y Seguro, Tipo de Cambio) y al menos un ítem — sí son obligatorios: si falta alguno, al generar el PDF avisa cuáles son y los marca en rojo.
3. Apretar **Terminar y generar PDF**: se descarga `Cotizacion_<cliente>_<fecha>.pdf` con el mismo formato del talonario.

## Aplicación de escritorio (para varias PC)

Se genera con:

```
npm install        (la primera vez)
npm run dist
```

`npm run dist` prepara solo la caché de electron-builder (script `scripts/preparar_build.js`), así el build funciona a la primera en cualquier máquina, sin permisos de administrador.

Quedan dos archivos en `dist/`:

- **`Instalador-Cotizaciones-WoodTools-1.0.0.exe`** — se instala con doble clic, crea el acceso directo **Cotizaciones WoodTools** en el escritorio y el menú Inicio. No pide permisos de administrador.
- **`Cotizaciones-WoodTools-Portable-1.0.0.exe`** — no necesita instalación: se ejecuta directo. Sirve para correrlo desde un pendrive o una carpeta compartida en red.

### 32 y 64 bits

Los dos `.exe` sirven para cualquier PC con Windows. Cada uno lleva adentro la
versión de 64 bits y la de 32 bits, y al ejecutarse detecta solo cuál le
corresponde a esa máquina: no hay que elegir nada ni repartir archivos distintos
según la PC. En una PC con Windows ARM corre la de 64 bits por emulación.

Como consecuencia cada archivo pesa alrededor del doble que uno de una sola
arquitectura (son dos programas en uno). Si alguna vez hiciera falta armar uno
para una sola, se saca la que no se usa en `package.json` →
`build.win.target` (`"x64"` o `"ia32"`).

Requisito mínimo: **Windows 7 SP1 o superior**, tanto en 32 como en 64 bits.

### Por qué Electron está clavado en la versión 22

`package.json` fija `electron` en `^22.3.27` **a propósito**: la 22 es la última
que arranca en Windows 7, 8 y 8.1. De la 23 en adelante Electron exige Windows 10
o superior, y en una PC vieja el programa directamente no abre — lo peor es que el
instalador igual termina bien y crea el acceso directo, y recién al lanzarlo
Windows tira un `Error no especificado` que no explica nada.

**Mientras haya PC con Windows 7 en la empresa, no subir esa versión.** El día que
no quede ninguna, se actualiza Electron a la última y se rearman los `.exe`.

La contrapartida de quedarse en la 22 es que esa rama no recibe parches de
seguridad desde octubre de 2023, y por eso `npm install` muestra un cartel de
vulnerabilidades. En este caso el riesgo es acotado: la aplicación abre solo sus
propios archivos locales y lo único que pide por internet es el listado de
localidades cuando el país no es Argentina.

Para probar la aplicación sin empaquetar: `npm start`.

### Cómo repartirlo sin el aviso de Windows (SmartScreen)

El aviso azul "Windows protegió tu PC" aparece solo cuando el archivo viene marcado como descargado de internet (navegador, WhatsApp Web, Drive, mail). Para evitarlo:

- **Pendrive**: copiar el `.exe` a un pendrive y de ahí a cada PC → no aparece ningún aviso.
- **Carpeta compartida de red local**: tampoco suele mostrar el aviso.
- Si igual aparece: "Más información" → "Ejecutar de todas formas" (una sola vez por PC).

La única forma de que nunca aparezca, incluso bajándolo de internet, es firmar el ejecutable con un **certificado de firma de código** (es un servicio pago, p. ej. Azure Trusted Signing ≈ US$ 10/mes o un certificado OV ≈ US$ 100–400/año). Si algún día se contrata uno, electron-builder lo integra con unas pocas líneas de configuración.

## Aplicación para celular (Android / iOS)

Está en la carpeta `movil/`, hecha con Expo. Es **el mismo formulario**: la app del
celular no tiene una copia propia del código, muestra la app web de este repo
adentro de un WebView. Si cambia el cálculo del IVA o el formato del PDF se toca
`js/app.js` una sola vez y cambia en los tres lados (web, PC y celular).

Lo único que existe solo en el celular es la entrega del PDF: en un navegador
`doc.save()` dispara una descarga, pero en un teléfono no hay descargas, así que
está interceptado y el PDF sale por el menú de compartir de Android (guardarlo,
mandarlo por WhatsApp, por mail).

Para probarlo sin compilar nada, con la app **Expo Go** en el celular:

```
cd movil
npm install        (la primera vez)
npm start
```

Para generar el APK instalable, con una cuenta gratuita de Expo:

```
cd movil
npx eas-cli login
npm run apk
```

Los detalles (cuentas necesarias, costos de Google Play y Apple, y qué hay que
regenerar al tocar la app web) están en [movil/README.md](movil/README.md).

## Comportamiento de los campos

- **Fecha**: se completa sola con el día de hoy (se puede cambiar).
- **País**: buscador con todos los países (Argentina primera y precargada).
- **Localidad**: buscador según el país elegido. Para Argentina el listado está incluido (funciona sin internet); para otros países se consulta una API por internet, y si no hay conexión se puede escribir a mano.
- **C.U.I.T.**: se formatea solo con los guiones (XX-XXXXXXXX-X).
- **I.V.A.**: selector. Con "Consumidor final" o "Exento", el 21% se suma directo en el precio unitario apenas se termina de escribir el número (y si se cambia la condición después, los precios ya cargados se ajustan solos). Con "Responsable inscripto 21%", el precio unitario queda como se ingresó y el pie muestra dos renglones: "Subtotal" (sin IVA) y "Subtotal con IVA" (con el 21% sumado). En los demás modos el pie muestra un único "PRECIO TOTAL".
- **Tierra del Fuego**: si la localidad elegida (del listado) pertenece a la provincia de Tierra del Fuego, no se suma el 21% en ninguno de los tres modos de IVA (exención de la Ley 19.640). Al seleccionar/quitar una localidad de Tierra del Fuego, los precios ya cargados se reajustan solos.
- **Cantidad**: solo números.
- **% de descuento**: solo números, con "%" automático. Se descuenta del precio unitario del ítem en el total. En el PDF, la columna "% DE DESC." aparece solo si algún producto tiene descuento; cuando aparece, el valor figura únicamente en la celda del producto que lo tiene.
- **Precio unitario**: selector de moneda ($ pesos / U$ dólares) + valor.
- **Precio total (por fila)**: se calcula solo = precio unitario × cantidad de ese ítem (ya con el descuento aplicado), en la moneda de la fila.
- **Precio total (general)**: suma de cantidad × precio unitario de todos los ítems. Si todos son pesos, da en pesos; si todos son dólares, en dólares; si hay mezcla, los dólares se pasan a pesos con el tipo de cambio.
- **Vigencia de Cotización**: solo números, con " días" automático.
- **Condiciones de Pago**: selector (Transferencia, Efectivo, Link de pago, Tarjeta de Débito/Crédito, Otros). Con "Otros" aparece un campo para detallar.
- **Tipo de Cambio**: valor de U$ 1 en pesos. Obligatorio; se usa para convertir los ítems en dólares.

## Estructura

```
index.html                  Formulario
css/styles.css              Estilos (imita el talonario en papel)
js/app.js                   Lógica del formulario y armado del PDF
js/logos.js                 Logos en base64 (se incrustan en el PDF)
js/paises.js                Lista de países (generada)
js/localidades_ar.js        Localidades de Argentina (generada)
js/lib/                     jsPDF y AutoTable (locales, funciona sin internet)
scripts/generar_paises.js   Regenera js/paises.js (node scripts/generar_paises.js)
Imagenes/                   Logos originales (se ven en la página web)
electron/main.js            Ventana de la aplicación de escritorio
movil/                      App de celular (Expo) - ver movil/README.md
```

## Notas

- Si se cambian los logos de la carpeta `Imagenes`, hay que regenerar `js/logos.js` (son los mismos logos convertidos a base64 para el PDF).
- Los datos fijos de la empresa (CUIT, dirección, teléfonos) están en `index.html` (parte visible) y en `js/app.js` (parte del PDF).
- Para actualizar las localidades argentinas: descargar de `https://apis.datos.gob.ar/georef/api/localidades?campos=nombre,provincia.nombre&max=5000` y regenerar `js/localidades_ar.js`.
# cotizador_woodtools
