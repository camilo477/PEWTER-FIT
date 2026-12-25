package lat.camiska.pewterfit;

/** Todas las marcas de tiempo de esta clase son milisegundos de reloj monotónico. */
final class RouteMeter {
    private long accumulated;
    private long started;
    private long lastSample;
    private long lastFix;
    private long anchor;
    private float anchorAccuracy;
    private double meters;
    private boolean running;

    RouteMeter(long now) {
        resume(now);
    }

    void loseSignal() { lastFix = anchor = -1; }
    boolean running() { return running; }
    double distance() { return meters; }
    long duration(long now) { return accumulated + (running ? Math.max(0, now - started) : 0); }
    boolean hasFix(long now) { return running && lastFix >= 0 && now - lastFix <= 15000; }

    void pause(long now) {
        accumulated = duration(now);
        running = false;
    }

    void resume(long now) {
        if (running) return;
        running = true;
        started = now;
        lastSample = lastFix = anchor = -1;
    }

    // true pide sustituir la referencia en memoria. Los pasos cortos se acumulan
    // respecto a la misma referencia hasta superar el margen de ruido.
    boolean sample(long now, long time, float accuracy, float speed, double distance) {
        if (!running || time < started || time <= lastSample || time > now || now - time > 10000 ||
            !Float.isFinite(accuracy) || accuracy <= 0 || accuracy > 25 || !Double.isFinite(distance) ||
            distance < 0 || !Float.isFinite(speed) || speed > 8) return false;
        lastSample = time;
        if (anchor >= 0 && time - lastFix <= 20000) {
            // Una parada prolongada no debe dar margen para aceptar un salto al volver a andar.
            double seconds = Math.min(time - anchor, time - lastFix + 3000) / 1000.0;
            double uncertainty = Math.max(accuracy, anchorAccuracy);
            double speedLimit = speed < 0 ? 8 : Math.min(8, speed + 2.5);
            if (distance > seconds * speedLimit + Math.min(5, uncertainty)) return false;
            lastFix = time;
            // La velocidad GNSS ayuda a separar la deriva en reposo de una caminata lenta.
            if (speed >= 0 && speed < 0.45f) return false;
            double threshold = speed >= 0.45f ? Math.max(2, Math.min(4, uncertainty * 0.45))
                : Math.max(4, Math.min(10, uncertainty));
            if (distance < threshold) return false;
            meters += distance;
        }
        // Primera posición, reanudación o señal recuperada tras un intervalo largo.
        lastFix = anchor = time;
        anchorAccuracy = accuracy;
        return true;
    }
}
