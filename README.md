# Pewter Fit

Aplicación personal de entrenamiento de fuerza, cardio y movilidad. La rutina
se repite cada semana de forma indefinida, con descanso el sábado y el domingo.

## Uso

**Hoy** abre el entrenamiento de la fecha local del dispositivo. Toca un día
para consultarlo o usa las flechas para cambiar de semana conservando el día
de la semana. Pulsa **Hoy** para volver a la fecha actual.

Toca la fila de un ejercicio para marcarlo o desmarcarlo. En flexibilidad,
toca el nombre o la flecha para ver los estiramientos y usa el círculo para
marcar toda la rutina. La sesión diaria dura 15 minutos. El miércoles hay
dos rondas independientes de 15 minutos. La rutina completa cuenta como un
solo ejercicio en el progreso general.

Calendario y Progreso siguen deshabilitados.

## Guardado local

La primera marca de cada fecha guarda una copia de la rutina y sus ejercicios
en IndexedDB mediante Dexie.js. Cada cambio se guarda automáticamente. Aunque
desmarques todos los ejercicios, la sesión conserva la rutina original.
Consultar una fecha no crea una sesión.

El progreso se conserva al cerrar el navegador o reiniciar el equipo mientras
mantengas los datos del sitio en el mismo perfil. Borrar esos datos elimina
las sesiones. Si se produce un error, pulsa **Reintentar** antes de cerrar la
página. No hay sincronización en la nube.

## Tecnologías

React, TypeScript en modo estricto, Vite, Tailwind CSS, Lucide React e Inter
alojada localmente mediante Fontsource.

## Requisitos

Node.js 20.19 o superior de la rama 20, o Node.js 22.12 en adelante, y npm.

## Instalación y ejecución local

Desde la raíz del proyecto, instala las dependencias y arranca Vite.

```bash
npm ci
npm run dev
```

Usa siempre <http://127.0.0.1:5173/>. IndexedDB separa los datos por origen,
por lo que `localhost` u otro puerto tendrían un almacenamiento distinto.
Si el servidor del proyecto ya está activo, utiliza esa misma dirección.
Si el puerto está ocupado, Vite informa del conflicto y no cambia de puerto.

## Compilación

```bash
npm run build
```

El comando comprueba los tipos y genera los archivos de la aplicación en
`dist/`.

Consulta las [fases del proyecto](docs/ROADMAP.md).
