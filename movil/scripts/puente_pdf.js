// Puente entre la app web y la app nativa. Este archivo se inyecta al final del
// HTML empaquetado (lo hace empaquetar_web.js); no se ejecuta en la web ni en la
// versión de escritorio, porque ahí window.ReactNativeWebView no existe.
//
// El formulario termina llamando a doc.save(nombre), que en un navegador dispara
// una descarga. En un celular no hay descarga: hay que pasarle el PDF a React
// Native para que lo guarde y abra el menú de compartir.
(function () {
  if (!window.ReactNativeWebView) return;   // en la web y en la PC no cambia nada

  var jspdf = window.jspdf;
  if (!jspdf || !jspdf.jsPDF) return;

  var Original = jspdf.jsPDF;

  // OJO: jsPDF le asigna save() a CADA documento como propiedad propia, así que
  // parchear jsPDF.prototype.save no sirve de nada (la propiedad de la instancia
  // lo tapa). Hay que envolver el constructor y reemplazar el save del documento
  // recién creado. app.js lee window.jspdf.jsPDF recién al apretar el botón, así
  // que alcanza con reemplazarlo acá.
  function jsPDFParaCelular() {
    var doc = Reflect.construct(Original, arguments);

    doc.save = function (nombre) {
      try {
        // datauristring viene como "data:application/pdf;...;base64,XXXX"
        var datos = this.output('datauristring').replace(/^data:[^,]*,/, '');
        window.ReactNativeWebView.postMessage(JSON.stringify({
          tipo: 'pdf',
          nombre: nombre,
          base64: datos
        }));
      } catch (e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          tipo: 'error',
          mensaje: String((e && e.message) || e)
        }));
      }
      return this;
    };

    return doc;
  }

  // Que el envoltorio se comporte igual que el original para todo lo demás
  // (jsPDF.API, jsPDF.version, y lo que hayan agregado los plugins como AutoTable).
  jsPDFParaCelular.prototype = Original.prototype;
  Object.getOwnPropertyNames(Original).forEach(function (clave) {
    if (clave === 'prototype' || clave === 'length' || clave === 'name') return;
    try { jsPDFParaCelular[clave] = Original[clave]; } catch (e) { /* solo lectura */ }
  });

  jspdf.jsPDF = jsPDFParaCelular;
})();
