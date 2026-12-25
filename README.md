# Pewter Fit

Aplicación personal de entrenamiento de fuerza, cardio y movilidad. La rutina
se repite cada semana de forma indefinida, con descanso el sábado y el domingo.

## Uso

**Hoy** abre el entrenamiento de la fecha local del dispositivo. Toca un día
para consultarlo o usa las flechas para cambiar de semana conservando el día
de la semana. Pulsa **Hoy** para volver a la fecha actual.

El círculo marca o desmarca un ejercicio. Puedes usarlo sin registrar series.
En ejercicios con flecha, el nombre abre el registro. En los demás, también
puedes tocar el nombre para marcarlos.
La flexibilidad tiene una sola marca y su duración predeterminada es de
15 minutos, o 30 los miércoles. En sesiones antiguas se conservan los datos originales
y la marca indica si se completó toda la rutina.

Calendario y Progreso siguen deshabilitados.

## Registrar series

Toca un ejercicio con flecha para anotar repeticiones o segundos. Solo se
abre uno a la vez. Si ya tienes series confirmadas, verás la última sesión
compatible anterior a esa fecha. Los números atenuados son sugerencias.
Sin historial, se propone el máximo planificado y el peso queda vacío.

- Acepta la sugerencia marcando el círculo de la serie o toca un valor para
  cambiarlo. Puedes usar el teclado o los controles **−** y **+**. Al salir
  del campo se guarda el valor escrito. El borrador de goma quita el peso.
- El peso admite coma o punto decimal. Cero y peso vacío son valores distintos.
  Toca el método de carga para elegir la modalidad y la unidad (kg o lb).
  Si ya hay valores registrados, el cambio se aplica a las próximas sesiones
  y la actual conserva su modalidad y unidad.
- **Agregar serie** añade una serie solo a esa sesión. Toca el signo menos
  junto al número de una serie adicional para quitarla.

Al completar todas las series se marca el ejercicio. Si desmarcas el círculo
general en ese momento, las series se desmarcan y conservan sus valores.
Marcar el ejercicio manualmente deja intactas las series parciales y no
genera resultados. La barra de progreso siempre cuenta ejercicios.

## Personalizar un entrenamiento

Selecciona una fecha con entrenamiento, abre los tres puntos junto al nombre
de la rutina y elige **Editar entrenamiento**. En el menú de tres puntos del
editor, **Editar información** permite cambiar el nombre, la ubicación y la
descripción. Solo el nombre es obligatorio.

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
La aplicación conserva las series compatibles y pide confirmación antes de
quitar marcas o datos registrados. **Cancelar** en el diálogo permite volver
al borrador.

### Descansos y entrenamientos nuevos

En un día de descanso, abre los tres puntos y elige **Crear entrenamiento**.
Ponle un nombre y agrega al menos un ejercicio antes de guardar.

Para descansar un día de entrenamiento, selecciona **Convertir en descanso**
en el editor. Revisa el borrador y elige el alcance al guardar. Si ya tienes
marcas o series, **Desde la próxima semana** conserva la sesión actual y su progreso.
Si ya hay una versión programada para esa misma semana, se respeta.

### Copiar un entrenamiento

En el menú del descanso o del editor, elige **Copiar entrenamiento de otro
día**. Busca la fecha de origen por semana o con **Ir a fecha**. Revisa la
vista previa y pulsa **Usar copia**. Puedes ajustar la copia antes de guardar.

La copia conserva los ejercicios y sus vídeos. Las marcas y los resultados
se quedan en su fecha. Puedes conservar también el vídeo general. Su referencia
se guarda al confirmar los cambios y comparte el archivo local sin duplicarlo.

### Recuperar una rutina

En los tres puntos del editor puedes sustituir el borrador y revisarlo antes
de guardar.

- **Recuperar rutina habitual** carga la plantilla semanal vigente en esa
  fecha. Para deshacer una excepción, elige **Solo esta fecha** después de
  recuperarla. Si no hay progreso, la fecha volverá a seguir la plantilla
  hasta la primera marca o registro de serie.
- **Restaurar rutina original** recupera el entrenamiento completo o el
  descanso predeterminado del día. Puedes guardarlo para una fecha o como
  una nueva versión semanal.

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

Pewter Fit guarda en IndexedDB mediante Dexie.js las sesiones, las versiones
semanales, los resultados por fecha y ejercicio y las preferencias de carga
por ejercicio. Abrir el registro no crea una sesión. La primera marca o el
primer valor introducido fija la rutina de esa fecha. Desmarcar todos los
ejercicios conserva la sesión.

Al consultar una fecha, su sesión propia tiene prioridad. En su ausencia se
usa la última versión vigente para ese día de la semana o, si aún no hay
ninguna, la rutina original. Consultar una fecha no crea registros. El
guardado semanal actualiza la sesión y la plantilla en una sola transacción.

El progreso se conserva al cerrar el navegador o reiniciar el equipo mientras
mantengas los datos del sitio en el mismo perfil. Borrar esos datos elimina
las sesiones, los resultados, las preferencias, las plantillas personalizadas,
los enlaces y los vídeos locales.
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
