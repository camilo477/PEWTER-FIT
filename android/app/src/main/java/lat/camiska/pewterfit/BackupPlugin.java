package lat.camiska.pewterfit;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "Backup")
public final class BackupPlugin extends Plugin {
    private volatile Uri destination;

    // El selector y el estado guardado de la actividad solo reciben el nombre.
    @PluginMethod public void chooseDestination(PluginCall call) {
        destination = null;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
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
            destination = uri;
            call.resolve(new JSObject().put("selected", true));
        } else {
            call.reject("No se pudo elegir el destino.");
        }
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
