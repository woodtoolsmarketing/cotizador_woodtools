// Genera web-empaquetada.js: toda la app web (HTML + CSS + JS + logos) metida en
// un único string, para que el WebView la cargue sin depender de archivos sueltos.
//
// La app del celular NO tiene su propia copia del formulario: reusa la misma que
// la web y la de escritorio. Se toca js/app.js una vez y cambia en los tres lados.
//
// Se ejecuta con "npm run empaquetar", y solo, como paso previo de "npm start".

const fs = require('fs');
const path = require('path');

const RAIZ_WEB = path.join(__dirname, '..', '..');
const SALIDA = path.join(__dirname, '..', 'web-empaquetada.js');

const leer = (...partes) => fs.readFileSync(path.join(RAIZ_WEB, ...partes), 'utf8');

// Mismo orden que en index.html: app.js necesita que jsPDF y los datos ya estén.
const SCRIPTS = [
  ['js', 'lib', 'jspdf.umd.min.js'],
  ['js', 'lib', 'jspdf.plugin.autotable.min.js'],
  ['js', 'logos.js'],
  ['js', 'paises.js'],
  ['js', 'localidades_ar.js'],
  ['js', 'app.js'],
];

// El parser de HTML corta un bloque <script> en el primer "</script" que ve, sin
// importar que esté adentro de un string de JavaScript. "<\/script" es idéntico
// para el motor de JS y no lo corta.
const escaparCierre = (codigo) => codigo.replace(/<\/script/gi, '<\/script');

// Dos trampas que este reemplazo tiene que evitar:
//   1. String.replace interpreta $& y $' dentro del reemplazo, y el código
//      minificado está lleno de $. Pasando una función se inserta tal cual.
//   2. replace() cambia solo la PRIMERA aparición. jsPDF, por ejemplo, trae el
//      texto "</body></html>" adentro de un string; insertar ahí a ciegas parte
//      la librería al medio. Si el patrón no es único es un error acá, no un
//      resultado silenciosamente mal armado.
const reemplazar = (html, buscado, contenido, queEs) => {
  const apariciones = html.split(buscado).length - 1;
  if (apariciones === 0) {
    throw new Error(
      'No encontré ' + queEs + ' (buscaba: ' + buscado + ').\n' +
      'Si cambió index.html, hay que actualizar movil/scripts/empaquetar_web.js.'
    );
  }
  if (apariciones > 1) {
    throw new Error(
      queEs + ' aparece ' + apariciones + ' veces (buscaba: ' + buscado + ').\n' +
      'El reemplazo sería ambiguo: hay que hacerlo antes de embeber los scripts.'
    );
  }
  return html.replace(buscado, () => contenido);
};

// Puente con la app nativa: el codigo vive en scripts/puente_pdf.js. Aca solo se
// envuelve en una etiqueta <script> para pegarlo al final del documento.
const PUENTE_PDF =
  '<script>\n' +
  escaparCierre(fs.readFileSync(path.join(__dirname, 'puente_pdf.js'), 'utf8')) +
  '\n<' + '/script>';

let html = leer('index.html');

// 1) La hoja de estilos, embebida.
html = reemplazar(
  html,
  '<link rel="stylesheet" href="css/styles.css">',
  '<style>\n' + leer('css', 'styles.css') + '\n</style>',
  'la etiqueta del CSS'
);

// 2) El favicon apunta a un archivo que no se empaqueta; en una app no se usa.
html = html.replace(/[ \t]*<link rel="icon"[^>]*>\n?/, '');

// 3) Los logos de la cabecera son archivos de Imagenes/. Reusamos los mismos
//    logos que ya están en base64 para el PDF, así no hay imágenes sueltas.
const logos = new Function(
  leer('js', 'logos.js') + '\nreturn { LOGO_WOODTOOLS, LOGO_DIAMANTE };'
)();
html = reemplazar(html, 'src="Imagenes/WoodTools.png"',
  'src="' + logos.LOGO_WOODTOOLS + '"', 'el logo de WoodTools');
html = reemplazar(html, 'src="Imagenes/WoodTools Diamante.png"',
  'src="' + logos.LOGO_DIAMANTE + '"', 'el logo de WoodTools Diamante');

// 4) El puente del PDF va último en el documento, para que jsPDF ya exista cuando
//    corra. Se inserta ahora, mientras </body> todavía es único: una vez embebidas
//    las librerías el HTML pasa a tener otros "</body>" adentro de sus strings.
html = reemplazar(html, '</body>', PUENTE_PDF + '\n</body>', 'el cierre de <body>');

// 5) Cada <script src="..."> pasa a ser el código escrito ahí mismo.
for (const partes of SCRIPTS) {
  const etiqueta = '<script src="' + partes.join('/') + '"></script>';
  html = reemplazar(
    html,
    etiqueta,
    '<script>\n' + escaparCierre(leer(...partes)) + '\n</script>',
    'el script ' + partes.join('/')
  );
}

fs.writeFileSync(
  SALIDA,
  '// ARCHIVO GENERADO - no editarlo a mano.\n' +
  '// Lo produce movil/scripts/empaquetar_web.js a partir de la app web que está\n' +
  '// en el directorio de arriba. Para regenerarlo: npm run empaquetar\n' +
  'module.exports = ' + JSON.stringify(html) + ';\n'
);

console.log(
  'web-empaquetada.js generado: ' +
  (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB de HTML autocontenido.'
);
