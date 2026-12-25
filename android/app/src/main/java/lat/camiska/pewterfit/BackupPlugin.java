package lat.camiska.pewterfit;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
import androidx.activity.result.ActivityResult;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

@CapacitorPlugin(name = "Backup")
public final class BackupPlugin extends Plugin {
    private volatile Uri destination;
    private OutputStream zip;
    private Uri zipUri;

    @Override public void load() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) ||
            !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER)) return;

        // Solo el documento principal local puede enviar bloques. Se confirma cada
        // escritura antes de que el WebView entregue el siguiente bloque binario.
        WebViewCompat.addWebMessageListener(getBridge().getWebView(), "PewterZip",
            Collections.singleton("https://localhost"), (view, message, origin, mainFrame, reply) -> {
                if (!mainFrame || message.getType() != WebMessageCompat.TYPE_ARRAY_BUFFER) return;
                byte[] bytes = message.getArrayBuffer();
                getBridge().execute(() -> {
                    String result = append(bytes);
                    view.post(() -> reply.postMessage(result));
                });
            });
    }

    // El selector y el estado guardado de la actividad solo reciben el nombre.
    @PluginMethod public void chooseDestination(PluginCall call) {
        destination = null;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(Boolean.TRUE.equals(call.getBoolean("video")) ? "application/zip" : "application/json")
            .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "PewterFit.json"));
        getActivity().runOnUiThread(() -> {
            try {
                startActivityForResult(call, intent, "selected");
            } catch (RuntimeException error) {
                call.reject("No se pudo abrir el selector de archivos.");
            }
        });
    }

    @ActivityCallback private void selected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        Uri uri = data != null ? data.getData() : null;
        if (result.getResultCode() == Activity.RESULT_CANCELED) {
            call.resolve(new JSObject().put("selected", false));
        } else if (result.getResultCode() == Activity.RESULT_OK && uri != null && "content".equals(uri.getScheme())) {
            if (Boolean.TRUE.equals(call.getBoolean("video"))) {
                getBridge().execute(() -> openZip(uri, call));
            } else {
                destination = uri;
                call.resolve(new JSObject().put("selected", true));
            }
        } else {
            call.reject("No se pudo elegir el destino.");
        }
    }

    private synchronized void openZip(Uri uri, PluginCall call) {
        closeZip(true);
        zipUri = uri;
        try {
            zip = getContext().getContentResolver().openOutputStream(uri, "wt");
            if (zip == null) throw new IOException();
            call.resolve(new JSObject().put("selected", true));
        } catch (IOException | RuntimeException error) {
            closeZip(true);
            call.reject("No se pudo crear el ZIP.");
        }
    }

    private synchronized String append(byte[] bytes) {
        if (zip == null || bytes == null || bytes.length > 1024 * 1024) return "error";
        try {
            zip.write(bytes);
            return "ok";
        } catch (IOException | RuntimeException error) {
            closeZip(true);
            return "error";
        }
    }

    @PluginMethod public void finishZip(PluginCall call) {
        if (closeZip(Boolean.TRUE.equals(call.getBoolean("cancel")))) call.resolve();
        else call.reject("No se pudo cerrar el ZIP.");
    }

    private synchronized boolean closeZip(boolean cancel) {
        if (zipUri == null) return cancel;
        boolean success = true;
        try {
            if (zip != null) zip.close();
        } catch (IOException | RuntimeException error) {
            success = false;
        }
        if (cancel || !success) {
            // Únicamente el documento nuevo devuelto por ACTION_CREATE_DOCUMENT.
            try {
                DocumentsContract.deleteDocument(getContext().getContentResolver(), zipUri);
            } catch (IOException | RuntimeException ignored) {
                // Algunos proveedores no permiten eliminar la copia incompleta.
            }
        }
        zip = null;
        zipUri = null;
        return success;
    }

    @Override protected void handleOnDestroy() {
        closeZip(true);
    }

    @PluginMethod public void write(PluginCall call) {
        // Capacitor ejecuta el método fuera del hilo de interfaz. La URI solo se utiliza una vez.
        Uri uri = destination;
        destination = null;
        String json = call.getString("json");
        if (uri == null || json == null) {
            call.reject("Vuelve a elegir dónde guardar la copia.");
            return;
        }
        try (OutputStream output = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (output == null) throw new IOException();
            output.write(json.getBytes(StandardCharsets.UTF_8));
        } catch (IOException | RuntimeException error) {
            call.reject("No se pudo escribir la copia.");
            return;
        }
        call.resolve();
    }
}
