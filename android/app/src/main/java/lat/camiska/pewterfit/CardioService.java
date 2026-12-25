package lat.camiska.pewterfit;

import android.Manifest;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.ResultReceiver;
import android.os.SystemClock;

import androidx.core.app.ServiceCompat;
import com.getcapacitor.JSObject;
import java.util.UUID;
import org.json.JSONException;

public final class CardioService extends Service implements LocationListener {
    static final String START = "start";
    private static final String KEY = "route";
    // El servicio, los botones y las llamadas del plugin se serializan en el hilo principal.
    private static CardioService active;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private LocationManager manager;
    private Location anchor;
    private RouteMeter meter;
    private String id, date, exerciseId, activity;
    private long startedAt;

    static SharedPreferences store(Context context) {
        return context.getSharedPreferences("cardio-tracking", MODE_PRIVATE);
    }

    static boolean precise(Context context) {
        return context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean enabled(Context context) {
        LocationManager gps = context.getSystemService(LocationManager.class);
        return gps != null && gps.isProviderEnabled(LocationManager.GPS_PROVIDER);
    }

    static JSObject state(Context context) throws JSONException {
        if (active != null) return active.snapshot();
        String saved = store(context).getString(KEY, null);
        if (saved == null) return null;
        JSObject route = new JSObject(saved);
        if (!"pending".equals(route.getString("status"))) {
            // El proceso anterior terminó sin cerrar el recorrido. Solo cuenta el último
            // intervalo medido, nunca el tiempo que pasó hasta volver a abrir la app.
            route.put("status", "pending").put("interrupted", true)
                .put("finishedAt", route.optLong("checkpointAt")).put("signal", false);
            store(context).edit().putString(KEY, route.toString()).apply();
        }
        return route;
    }

    static boolean command(Context context, String id, String action) throws JSONException {
        if ("acknowledge".equals(action)) {
            JSObject route = state(context);
            if (route == null) return true;
            if (!id.equals(route.getString("id")) || !"pending".equals(route.getString("status"))) return false;
            return store(context).edit().remove(KEY).commit();
        }
        return active != null && id.equals(active.id) && active.control(action);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && START.equals(intent.getAction())) {
            @SuppressWarnings("deprecation")
            ResultReceiver reply = intent.getParcelableExtra("reply");
            boolean success = false;
            if (active == null && !store(this).contains(KEY) && precise(this) && enabled(this)) {
                try {
                    begin(intent);
                    success = true;
                } catch (RuntimeException error) {
                    release();
                }
            }
            if (reply != null) reply.send(success ? 1 : 0, null);
        } else if (intent != null && active == this && id.equals(intent.getStringExtra("id"))) {
            control(intent.getAction());
        }
        if (active != this) stopSelf(startId);
        return START_NOT_STICKY;
    }

    private void begin(Intent intent) {
        id = UUID.randomUUID().toString();
        date = intent.getStringExtra("date");
        exerciseId = intent.getStringExtra("exerciseId");
        activity = intent.getStringExtra("activityType");
        startedAt = System.currentTimeMillis();
        meter = new RouteMeter(SystemClock.elapsedRealtime());
        manager = getSystemService(LocationManager.class);
        RouteNotification.createChannel(this);
        ServiceCompat.startForeground(this, RouteNotification.ID, RouteNotification.build(this, snapshot()),
            ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        subscribe();
        active = this;
        checkpoint();
        handler.postDelayed(tick, 5000);
    }

    private void subscribe() {
        anchor = null;
        manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 3000L, 0f, this, Looper.getMainLooper());
    }

    private void unsubscribe() {
        anchor = null;
        if (manager == null) return;
        try {
            manager.removeUpdates(this);
        } catch (SecurityException ignored) {
            // Android ya retiró el acceso a la ubicación.
        }
    }

    private JSObject snapshot() {
        long now = SystemClock.elapsedRealtime();
        return new JSObject().put("id", id).put("date", date).put("exerciseId", exerciseId)
            .put("activityType", activity).put("startedAt", startedAt)
            .put("status", meter.running() ? "running" : "paused")
            .put("distanceMeters", meter.distance()).put("durationMs", meter.duration(now))
            .put("checkpointAt", System.currentTimeMillis()).put("signal", meter.hasFix(now));
    }

    private void checkpoint() {
        store(this).edit().putString(KEY, snapshot().toString()).apply();
    }

    private void updateNotification() {
        if (!RouteNotification.visible(this)) return;
        try {
            getSystemService(NotificationManager.class).notify(RouteNotification.ID, RouteNotification.build(this, snapshot()));
        } catch (SecurityException ignored) {
            // El usuario puede desactivar las notificaciones con el servicio en marcha.
        }
    }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (active != CardioService.this) return;
            if (!precise(CardioService.this)) {
                finish(true);
                return;
            }
            if (meter.running()) {
                checkpoint();
                updateNotification();
            }
            handler.postDelayed(this, 5000);
        }
    };

    private boolean control(String action) {
        if ("finish".equals(action)) {
            finish(false);
            return true;
        }
        if ("pause".equals(action) && meter.running()) {
            meter.pause(SystemClock.elapsedRealtime());
            unsubscribe();
        } else if ("resume".equals(action) && !meter.running() && precise(this) && enabled(this)) {
            try {
                subscribe();
            } catch (RuntimeException error) {
                return false;
            }
            meter.resume(SystemClock.elapsedRealtime());
        } else {
            return false;
        }
        checkpoint();
        updateNotification();
        return true;
    }

    private void finish(boolean interrupted) {
        JSObject route = snapshot().put("status", "pending").put("signal", false)
            .put("finishedAt", System.currentTimeMillis()).put("interrupted", interrupted);
        store(this).edit().putString(KEY, route.toString()).commit();
        release();
        stopSelf();
    }

    private void release() {
        handler.removeCallbacks(tick);
        unsubscribe();
        active = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
    }

    @Override public void onDestroy() {
        if (active == this) finish(true);
        super.onDestroy();
    }

    @Override public void onLocationChanged(Location location) {
        if (active != this || !meter.running() || !location.hasAccuracy()) return;
        if (!precise(this)) {
            finish(true);
            return;
        }
        float speed = location.hasSpeed() ? location.getSpeed() : -1f;
        if (meter.sample(SystemClock.elapsedRealtime(), location.getElapsedRealtimeNanos() / 1000000L,
                location.getAccuracy(), speed, anchor == null ? 0 : anchor.distanceTo(location))) {
            anchor = location;
            checkpoint();
        }
    }

    @Override public void onProviderDisabled(String provider) {
        anchor = null;
        if (meter != null) meter.loseSignal();
    }
    @Override public void onProviderEnabled(String provider) {}
    @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
}
