package lat.camiska.pewterfit;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ResultReceiver;
import android.provider.Settings;

import androidx.core.content.ContextCompat;
import androidx.lifecycle.Lifecycle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONException;

@CapacitorPlugin(name = "Cardio", permissions = {
    @Permission(alias = "location", strings = { Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION }),
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public final class CardioPlugin extends Plugin {
    private boolean needsNotifications() {
        return Build.VERSION.SDK_INT >= 33 &&
            getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            !CardioService.store(getContext()).getBoolean("notificationsAsked", false);
    }

    private JSObject access() {
        Context context = getContext();
        String location;
        if (CardioService.precise(context)) location = "precise";
        else if (context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED)
            location = "approximate";
        else if (!CardioService.store(context).getBoolean("locationAsked", false)) location = "prompt";
        else if (getActivity().shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION)) location = "denied";
        else location = "blocked";
        return new JSObject().put("location", location).put("gps", CardioService.enabled(context))
            .put("notifications", RouteNotification.visible(context)).put("askNotifications", needsNotifications());
    }

    @PluginMethod public void getAccess(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(access()));
    }

    @PluginMethod public void requestAccess(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String location = access().getString("location");
            if ("prompt".equals(location) || "denied".equals(location)) {
                CardioService.store(getContext()).edit().putBoolean("locationAsked", true).apply();
                requestPermissionForAlias("location", call, "locationResult");
            } else {
                locationResult(call);
            }
        });
    }

    @PermissionCallback private void locationResult(PluginCall call) {
        if (CardioService.precise(getContext()) && needsNotifications()) {
            CardioService.store(getContext()).edit().putBoolean("notificationsAsked", true).apply();
            requestPermissionForAlias("notifications", call, "notificationResult");
        } else {
            call.resolve(access());
        }
    }

    @PermissionCallback private void notificationResult(PluginCall call) {
        call.resolve(access());
    }

    @PluginMethod public void openSettings(PluginCall call) {
        Intent intent = Boolean.TRUE.equals(call.getBoolean("gps"))
            ? new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.fromParts("package", getContext().getPackageName(), null));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("No se pudieron abrir los ajustes.");
        }
    }

    @PluginMethod public void startTracking(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String date = call.getString("date", "");
            String exerciseId = call.getString("exerciseId", "");
            String activity = call.getString("activityType", "");
            if (!date.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}") || exerciseId.isEmpty() ||
                !("walking".equals(activity) || "running".equals(activity)) ||
                !getActivity().getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED) ||
                !CardioService.precise(getContext()) || !CardioService.enabled(getContext())) {
                call.reject("Abre la aplicación y comprueba el GPS y el permiso de ubicación precisa.");
                return;
            }
            Intent intent = new Intent(getContext(), CardioService.class).setAction(CardioService.START)
                .putExtra("date", date).putExtra("exerciseId", exerciseId).putExtra("activityType", activity)
                .putExtra("reply", new ResultReceiver(new Handler(Looper.getMainLooper())) {
                    @Override protected void onReceiveResult(int resultCode, Bundle data) {
                        if (resultCode == 1) call.resolve();
                        else call.reject("No se pudo iniciar el GPS. Comprueba si ya hay un recorrido.");
                    }
                });
            try {
                ContextCompat.startForegroundService(getContext(), intent);
            } catch (RuntimeException error) {
                call.reject("Android no permitió iniciar el GPS. Vuelve a intentarlo desde la aplicación.");
            }
        });
    }

    @PluginMethod public void getTrackingState(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                JSObject route = CardioService.state(getContext());
                JSObject result = new JSObject();
                if (route != null) result.put("route", route).put("access", access());
                call.resolve(result);
            } catch (JSONException error) {
                call.reject("No se pudo recuperar el recorrido guardado.");
            }
        });
    }

    @PluginMethod public void control(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                if (CardioService.command(getContext(), call.getString("id", ""), call.getString("action", ""))) {
                    call.resolve();
                } else {
                    call.reject("No se pudo aplicar el cambio. Revisa la ubicación y el estado del recorrido.");
                }
            } catch (JSONException error) {
                call.reject("No se pudo leer el recorrido.");
            }
        });
    }

    @Override protected void handleOnNewIntent(Intent intent) {
        if (RouteNotification.OPEN.equals(intent.getAction())) notifyListeners("openRoute", new JSObject(), true);
    }
}
