package lat.camiska.pewterfit;

/** Prueba local con posiciones en metros sobre un trayecto recto, sin usar el GPS de un dispositivo. */
public final class RouteMeterTest {
    private final RouteMeter meter = new RouteMeter(0);
    private double anchor;

    private void sample(long ms, double position, float speed) {
        if (meter.sample(ms, ms, 5, speed, Math.abs(position - anchor))) anchor = position;
    }

    private void expect(double meters, long ms, long now) {
        if (Math.abs(meter.distance() - meters) > 0.01 || meter.duration(now) != ms) {
            throw new AssertionError("Medición inesperada en " + now + " ms");
        }
    }

    public static void main(String[] args) {
        RouteMeterTest path = new RouteMeterTest();
        path.sample(0, 0, 0);
        path.sample(3000, 4, 0.1f);
        path.sample(6000, -3, -1);
        path.sample(9000, 0, 0);
        path.expect(0, 9000, 9000);

        // Pasos pequeños sin lectura de velocidad, caminata y salto espurio.
        path.sample(12000, 3, -1);
        path.sample(15000, 6, -1);
        path.sample(18000, 10, 1.3f);
        path.sample(21000, 210, 1.3f);
        path.sample(24000, 18, 1.3f);
        path.sample(24000, 25, 2);
        path.sample(22000, 30, 2);
        path.expect(18, 24000, 24000);

        // Trote, desplazamiento en pausa y primera posición tras reanudar.
        path.sample(27000, 27, 3);
        path.meter.pause(27000);
        path.sample(30000, 500, 2);
        path.expect(27, 27000, 70000);
        path.meter.resume(70000);
        path.sample(73000, 525, 3);
        path.sample(76000, 534, 3);
        path.expect(36, 33000, 76000);

        // Una lectura vieja, otra imprecisa y el retorno de la señal no unen el hueco.
        if (path.meter.sample(91000, 79000, 5, 3, 9) || path.meter.sample(93000, 93000, 40, 3, 45)) {
            throw new AssertionError("Muestra inválida");
        }
        path.sample(100000, 609, 3);
        path.sample(103000, 618, 3);
        path.expect(45, 60000, 103000);
    }
}
