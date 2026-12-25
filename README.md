# Pewter Fit

Aplicación personal de entrenamiento de fuerza, cardio y movilidad. La rutina
se repite cada semana de forma indefinida, con descanso el sábado y el domingo.

## Uso

**Hoy** abre el entrenamiento de la fecha local del dispositivo. Toca un día
para consultarlo o usa las flechas para cambiar de semana conservando el día
de la semana. Pulsa **Hoy** para volver a la fecha actual.

Toca el nombre o el círculo de un ejercicio para marcarlo o desmarcarlo.
La flexibilidad tiene una sola marca y su duración predeterminada es de
15 minutos, o 30 los miércoles. En sesiones antiguas se conservan los datos originales
y la marca indica si se completó toda la rutina.

Calendario y Progreso siguen deshabilitados.

## Editar ejercicios

Selecciona una fecha con entrenamiento, abre los tres puntos junto al nombre
de la rutina y elige **Editar entrenamiento**.

- Toca un ejercicio para cambiar su nombre, categoría o medición. Puedes
  elegir repeticiones, tiempo por serie, duración total, distancia en
  kilómetros (con coma o punto) o una marca simple.
- Usa **Agregar ejercicio** en un grupo o **Agregar en otra categoría**.
  Para quitar un ejercicio, toca la papelera y confirma. Debe quedar al menos uno.
- Arrastra el control de puntos para ordenar los ejercicios del grupo.
  Con el teclado, enfoca el control, pulsa Espacio, usa las flechas arriba
  o abajo y vuelve a pulsar Espacio para soltar.

Al pulsar **Guardar cambios**, elige dónde aplicar el borrador.

- **Solo esta fecha** guarda una sesión independiente, incluso sin marcas.
- **Este viernes y los siguientes** guarda la sesión elegida y actualiza la
  plantilla para los viernes siguientes sin sesión propia. El día se adapta
  a la fecha seleccionada. Si ya programaste otro cambio posterior, el
  diálogo muestra cuándo entrará en vigor.

Ambas opciones conservan las marcas de los ejercicios que siguen en la sesión.
Editar o quitar un ejercicio mantiene sus vídeos guardados. **Cancelar** en
el diálogo permite volver al borrador.

### Recuperar una rutina

En los tres puntos del editor puedes sustituir el borrador y revisarlo antes
de guardar.

- **Recuperar rutina habitual** carga la plantilla semanal vigente en esa
  fecha. Para deshacer una excepción, elige **Solo esta fecha** después de
  recuperarla. Si no hay marcas, la fecha volverá a seguir la plantilla hasta
  la primera marca. Si ya hay progreso, conservará su propia sesión.
- **Restaurar rutina original** carga los ejercicios predeterminados de ese
  día. Puedes guardarlos para una fecha o como una nueva versión semanal.

## Vídeos opcionales

Abre los tres puntos junto al nombre de un ejercicio o entrenamiento y elige
**Añadir vídeo**. Pega un enlace de YouTube o selecciona un vídeo compatible
del dispositivo, como MP4 o WebM. Para los archivos locales, **Guardar** se
activa cuando el navegador puede mostrar la vista previa. El botón de
reproducción abre el vídeo sin modificar el progreso.
Usa el mismo menú para cambiarlo o quitarlo.

Los vídeos se comparten entre fechas del mismo ejercicio o entrenamiento.
La flexibilidad diaria comparte un vídeo y la del miércoles puede tener otro.
YouTube necesita conexión y solo se carga al solicitar la reproducción o la
vista previa. Si el vídeo no se reproduce aquí, usa **Abrir en YouTube**.

Los archivos locales se guardan en el navegador, sin subirlos a un servidor.
Se pueden ver sin conexión mientras la aplicación esté abierta. Si reutilizas
el mismo archivo, solo se guarda una copia. Al quitar su última asociación se
elimina esa copia del navegador y el archivo original sigue en tu dispositivo.

## Guardado local

Pewter Fit guarda las sesiones y las versiones semanales en IndexedDB mediante
Dexie.js. La primera marca fija la rutina de esa fecha. Las marcas se guardan
automáticamente y desmarcarlas todas conserva la sesión.

Al consultar una fecha, su sesión propia tiene prioridad. En su ausencia se
usa la última versión vigente para ese día de la semana o, si aún no hay
ninguna, la rutina original. Consultar una fecha no crea registros. El
guardado semanal actualiza la sesión y la plantilla en una sola transacción.

El progreso se conserva al cerrar el navegador o reiniciar el equipo mientras
mantengas los datos del sitio en el mismo perfil. Borrar esos datos elimina
las sesiones, las plantillas personalizadas, los enlaces y los vídeos locales.
Si falla el guardado del progreso, pulsa **Reintentar** antes de cerrar
la página. No hay sincronización en la nube.

## Tecnologías

React, TypeScript en modo estricto, Vite, Tailwind CSS, dnd kit, Lucide React e Inter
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
