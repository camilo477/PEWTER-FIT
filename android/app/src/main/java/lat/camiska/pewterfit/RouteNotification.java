package lat.camiska.pewterfit;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import com.getcapacitor.JSObject;
import java.util.Locale;

final class RouteNotification {
    static final int ID = 7102;
    static final String OPEN = "lat.camiska.pewterfit.OPEN_CARDIO";
    private static final String CHANNEL = "cardio";
    private static final int FLAGS = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;

    static void createChannel(Context context) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Recorridos", NotificationManager.IMPORTANCE_LOW);
            channel.setSound(null, null);
            channel.enableVibration(false);
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    static boolean visible(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT < 26) return true;
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static PendingIntent action(Context context, String id, String action) {
        Intent intent = new Intent(context, CardioService.class).setAction(action)
            .setData(Uri.fromParts("pewterfit", id, null)).putExtra("id", id);
        return PendingIntent.getService(context, 0, intent, FLAGS);
    }

    static Notification build(Context context, JSObject route) {
        String id = route.getString("id");
        boolean paused = "paused".equals(route.getString("status"));
        String activity = "walking".equals(route.getString("activityType")) ? "Caminando" : "Trotando";
        Intent open = new Intent(context, MainActivity.class).setAction(OPEN)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        long seconds = route.optLong("durationMs") / 1000;
        String text = String.format(Locale.forLanguageTag("es-ES"), "%.2f km · %02d:%02d",
            route.optDouble("distanceMeters") / 1000, seconds / 60, seconds % 60);
        return new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_cardio)
            .setContentTitle("Pewter Fit · " + (paused ? "En pausa" : activity))
            .setContentText(text)
            .setContentIntent(PendingIntent.getActivity(context, 0, open, FLAGS))
            .setOngoing(true).setOnlyAlertOnce(true).setSilent(true).setShowWhen(false)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setCategory(Notification.CATEGORY_WORKOUT)
            .addAction(0, paused ? "Reanudar" : "Pausar", action(context, id, paused ? "resume" : "pause"))
            .addAction(0, "Finalizar", action(context, id, "finish"))
            .build();
    }
}
