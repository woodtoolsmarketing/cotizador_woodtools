// La app del celular es el mismo formulario de siempre corriendo dentro de un
// WebView. Todo lo visible sale de web-empaquetada.js, que se arma a partir de la
// app web del directorio de arriba (npm run empaquetar).
//
// Lo único que hace falta resolver en nativo es el PDF: el formulario lo genera
// con jsPDF y llama a save(), que en un navegador dispara una descarga. Acá ese
// save() está interceptado (movil/scripts/puente_pdf.js) y nos manda el PDF en
// base64; nosotros lo escribimos en disco y abrimos el menú de compartir.

import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import HTML from './web-empaquetada';

// Un origen propio para la página. Sin esto Android la trata como "about:blank" y
// bloquea el fetch del listado de localidades de los países que no son Argentina.
// No se descarga nada de este dominio: todo el contenido va embebido.
const ORIGEN = 'https://cotizaciones.woodtools.local/';

export default function App() {
  const [cargando, setCargando] = useState(true);

  const entregarPdf = useCallback(async (nombre, base64) => {
    // En la caché: es un archivo de paso, lo que importa es lo que el usuario
    // elija en el menú de compartir (guardarlo, mandarlo por mail, WhatsApp...).
    const archivo = new File(Paths.cache, nombre);
    archivo.create({ overwrite: true });
    archivo.write(base64, { encoding: 'base64' });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(archivo.uri, {
        mimeType: 'application/pdf',
        dialogTitle: nombre,
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('PDF generado', 'Quedó guardado en:\n' + archivo.uri);
    }
  }, []);

  const alRecibirMensaje = useCallback(
    async (evento) => {
      let mensaje;
      try {
        mensaje = JSON.parse(evento.nativeEvent.data);
      } catch {
        return; // no es un mensaje nuestro
      }

      if (mensaje.tipo === 'error') {
        Alert.alert('No se pudo armar el PDF', String(mensaje.mensaje));
        return;
      }
      if (mensaje.tipo !== 'pdf') return;

      try {
        await entregarPdf(mensaje.nombre, mensaje.base64);
      } catch (e) {
        Alert.alert('No se pudo guardar el PDF', String((e && e.message) || e));
      }
    },
    [entregarPdf]
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={estilos.pantalla}>
        <StatusBar style="dark" />
        <WebView
          source={{ html: HTML, baseUrl: ORIGEN }}
          originWhitelist={['*']}
          onMessage={alRecibirMensaje}
          onLoadEnd={() => setCargando(false)}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          // El formulario ya trae su propio diseño para pantallas chicas
          // (css/styles.css, @media max-width 768px), así que se deja tal cual.
          style={estilos.web}
        />
        {cargando && (
          <View style={estilos.cargando}>
            <ActivityIndicator size="large" />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#ffffff' },
  web: { flex: 1, backgroundColor: '#ffffff' },
  cargando: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
});
