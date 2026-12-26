# Pewter Fit 1.1.0

Aplicación personal de entrenamiento de fuerza, cardio y movilidad para
web y Android. Ambas versiones comparten el mismo frontend React. La rutina
se repite cada semana de forma indefinida, con descanso el sábado y el domingo
de forma predeterminada.

Puedes personalizar cada sesión o la planificación semanal, marcar ejercicios,
registrar series, usar vídeos, descansos y cronómetros, y consultar el calendario
y la evolución de fuerza, cardio, flexibilidad y medidas corporales. Android
también permite medir recorridos con GPS. Los datos se guardan localmente y
puedes trasladarlos mediante [copias JSON y ZIP](#copias-de-seguridad).

## Instalar la versión personal en Android

La Release `PewterFit-1.1.0.apk` (código 3) actualiza la 1.0.0 (código 2)
con el mismo paquete, certificado y origen interno. Haz una copia de los
datos y vídeos antes de actualizar. Copia el instalador de `releases/`
al teléfono por USB, ábrelo desde el gestor de archivos y elige **Actualizar**.
Si Android rechaza la firma, conserva la instalación y sus datos.
Si Android pide permiso para instalar desde esa fuente, concédelo solo
para esta instalación. El instalador y las claves quedan fuera de Git.

**Si ya utilizas la versión de pruebas**, su firma debug es distinta.
Antes de sustituirla, exporta los datos JSON y los vídeos disponibles en ZIP
desde **Hoy → Configuración → Copias de seguridad**. Copia los archivos al PC
y comprueba su restauración en un perfil de navegador vacío. Verifica el
historial y que los vídeos se reproduzcan. Conserva la instalación anterior
si falta algo. Desinstalarla borra sus datos privados.

Solo después de comprobar las copias, si decides hacer el cambio de firma,
retira manualmente la versión debug, instala la Release y restaura primero
el JSON y después el ZIP. Las siguientes actualizaciones Release se instalan
directamente sobre la versión anterior.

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

La barra inferior permite consultar **Calendario** y **Progreso**, o regresar
a la fecha actual con **Hoy**.

### Elegir dónde entrenar

Debajo del nombre del entrenamiento en **Hoy**, toca la modalidad y elige
**Gimnasio**, **Casa con pesas** o **Casa sin pesas**. La elección queda
guardada solo para la fecha seleccionada. Vuelve a elegir una modalidad
para recuperar los ejercicios que habías personalizado en esa fecha.

Los lunes, martes, jueves y viernes empiezan en Gimnasio. En casa tienes
5 minutos de calentamiento y 8 de marcha rápida en el sitio, sin saltos.
La opción con pesas solo requiere dos mancuernas y espacio en el suelo.
Sin pesas basta con el suelo y una pared. Los ejercicios de espalda sin
equipo trabajan el control escapular y tienen registros distintos de los
remos y las dominadas. Consulta las [15 rutinas con sus cantidades](docs/RUTINAS.md).

El miércoles empieza en Casa sin pesas y conserva el plan de casa y parque.
Si prefieres quedarte en casa, antes de iniciar el cronómetro o registrar
el cardio, toca **Trote suave por el barrio** y elige **Usar «Marcha rápida
en el sitio» esta fecha**. La duración sigue siendo de 15 a 25 minutos.
Puedes usar la pared para la sentadilla profunda asistida. Sábado y domingo
siguen siendo descansos por defecto.

La aplicación conserva los resultados compatibles. Si el objetivo incluye
menos series, las que ya tienen valores se mantienen como adicionales.
Si hay datos incompatibles, revisa los ejercicios y las cantidades del aviso
antes de decidir. **Cancelar** deja la sesión intacta. Confirmar elimina
esos resultados incluso si después recuperas la rutina. Para cambiar de
modalidad, finaliza el cronómetro, cierra los temporizadores y guarda o
descarta los recorridos GPS pendientes de esa fecha. La duración finalizada
se conserva.

## Copias de seguridad

En **Hoy**, pulsa el engranaje de la esquina superior derecha para abrir
**Copias de seguridad**. Puedes hacerlo sin conexión con la aplicación abierta.

### Transferir entrenamientos y vídeos entre el PC y Android

1. En el dispositivo de origen pulsa **Exportar datos**. Guarda el archivo
   `PewterFit-AAAA-MM-DD.json`. El navegador lo descarga y Android permite
   elegir una carpeta.
2. Para llevar también tus vídeos, revisa el número de archivos disponibles
   y su tamaño en **Vídeos locales**. Pulsa **Exportar vídeos** y guarda
   `PewterFit-Videos-AAAA-MM-DD.zip`. Si faltan archivos vinculados, la
   aplicación te avisa y solo incluye los disponibles. Si no hay ninguno,
   la restauración sigue disponible.
3. Copia ambos archivos por USB del teléfono al PC o en sentido contrario.
   Déjalos sin modificar, sin descomprimir y en un lugar privado. Contienen
   datos personales y vídeos sin cifrar.
4. En el destino, finaliza el cronómetro y cualquier temporizador. Guarda
   o descarta los recorridos GPS pendientes. Pulsa **Restaurar datos**,
   elige el JSON y revisa la fecha y las cantidades. **Exportar datos
   actuales** permite hacer una copia previa. **Reemplazar datos** sustituye
   los registros y asociaciones en una única transacción. Si falla la
   escritura, se conservan los datos anteriores.
5. Pulsa **Restaurar vídeos**, selecciona el ZIP y comprueba el tamaño y
   cuántos vídeos son nuevos. Confirma con **Restaurar vídeos**. Mantén la
   aplicación abierta hasta que termine. Puedes cancelar y repetir la
   importación. Se conservan los archivos completos ya guardados.

El JSON de la fase 08A sigue siendo compatible. Incluye rutinas, sesiones,
marcas, series, duraciones finalizadas, preferencias, recorridos guardados,
mediciones, enlaces de YouTube y referencias a vídeos locales. Excluye las
cuentas activas, los recorridos pendientes y los archivos multimedia.
Restaurarlo conserva los vídeos almacenados en el dispositivo.

El ZIP añade solo los archivos que faltan. Cada vídeo se identifica por
su contenido y se guarda una sola vez aunque se utilice en varios ejercicios
o entrenamientos. También puedes importar el ZIP primero. Al coincidir el
identificador con una referencia del JSON, el vídeo vuelve a estar disponible.
Importar el ZIP por sí solo conserva las asociaciones actuales. Los enlaces
de YouTube viajan únicamente en el JSON. Ambos dispositivos siguen guardando
sus datos por separado.

### Formato y límites de las copias

El JSON usa el formato 1 y el esquema 10 de IndexedDB. Incluye la modalidad
de cada sesión, las demás rutinas guardadas para esa fecha y las plantillas
de cada modalidad. La versión 1.1.0 también restaura los JSON del esquema 9
de la 1.0.0. Para restaurar un JSON nuevo usa la versión 1.1.0. El ZIP tiene un
`manifest.json` independiente de versión 1 y conserva los originales sin
recompresión. Pewter Fit comprueba las rutas, tipos, tamaños, CRC e
identificadores de contenido antes de ofrecer la restauración. Utiliza
únicamente copias de confianza. La reproducción depende de los formatos
que admita el dispositivo.

La exportación usa `@zip.js/zip.js` con escritura por bloques y ZIP64
cuando hace falta. Para copias grandes usa Android con WebView actualizado
o Chrome o Edge de escritorio con selector de destino. En Android el puente
binario de AndroidX WebKit envía bloques de hasta 512 KiB al archivo elegido
sin permisos generales de almacenamiento. En navegadores sin escritura
directa, la descarga convencional admite hasta 256 MiB de vídeos.

El formato admite hasta 4096 vídeos, 256 GiB de contenido y 4 MiB de
manifiesto. La cuota del navegador, el espacio disponible y el sistema
de archivos pueden imponer límites menores. Para restaurar, reserva espacio
tanto para el ZIP como para los vídeos que falten.

## Recorridos de cardio

En **Hoy**, toca el nombre de un ejercicio de **Cardio** o **Regreso**
medido por distancia, duración total o marca simple. El círculo sigue
permitiendo completar el ejercicio sin registrar un recorrido.

- En Android, elige **Caminar** o **Trotar** y pulsa **Iniciar recorrido**.
  Espera la indicación de señal GPS. Puedes pausar, reanudar y finalizar
  desde el ejercicio o la notificación. **Finalizar recorrido** deja en
  marcha el cronómetro del entrenamiento si lo iniciaste. Al reanudar
  un recorrido en pausa se toma una nueva posición de referencia.
  El tiempo y la distancia de la pausa quedan fuera.
- Al finalizar, revisa la distancia, la duración y el ritmo medio por km.
  El ritmo aparece a partir de 10 metros. **Guardar recorrido** marca el
  ejercicio de la fecha de inicio. **Descartar** requiere confirmación.
  Si terminas desde la notificación, vuelve a la app para revisar el
  resultado antes de iniciar otro.
- Tanto en la web como en Android, **Registrar manualmente** permite
  introducir la actividad, los kilómetros (por ejemplo, `1,5` o `1.5`),
  los minutos y los segundos. Usa el lápiz para corregir un recorrido.
  Puedes registrar varios el mismo día, incluso en el mismo ejercicio.

Cada recorrido es independiente del cronómetro general y los temporizadores.
La distancia programada es solo una referencia. Los resultados permanecen
en la fecha original al copiar rutinas. El editor pide confirmación si un
cambio quita recorridos y protege los que están activos o pendientes.

## Progreso de cardio

En **Progreso → Cardio**, elige **Trotar** o **Caminar**. El periodo inicial
es de tres meses. Puedes cambiarlo a un mes, seis meses, un año o **Todo**.
El resumen suma la distancia y el tiempo efectivo de los recorridos guardados
de esa actividad hasta hoy. El ritmo medio se obtiene dividiendo el tiempo
total entre los kilómetros totales. Las marcas rápidas, los objetivos y los
recorridos pendientes de guardar quedan fuera.

Con dos o más recorridos puedes alternar entre **Ritmo** y **Distancia**.
Cada punto representa un recorrido en orden cronológico, incluso si hay
varios el mismo día. En **Ritmo**, los tiempos más rápidos por kilómetro
aparecen arriba. Toca un punto para consultar su fecha y sus valores.

El historial muestra primero los recorridos más recientes e indica si
proceden del GPS o del registro manual. Toca una fila para abrir el
entrenamiento de esa fecha. Al volver a **Progreso** se conservan los
filtros y la selección. Las correcciones se reflejan automáticamente.

## Progreso de flexibilidad

En **Progreso → Flexibilidad**, pulsa **Registrar** para anotar tu
**Alcance hacia los pies**. Escribe cuántos centímetros faltan entre las
puntas de los dedos de las manos y los dedos de los pies. Puedes usar coma
o punto decimal. Si ya los tocas, escribe **0**. Mide en condiciones
similares y sin forzar el movimiento.

La fecha inicial es hoy. Puedes registrar una medición por fecha, incluso
en días de descanso. El menú de tres puntos del historial permite corregir
la fecha o la distancia y eliminar una medición previa confirmación.
Esta medición es opcional e independiente del ejercicio diario.

El resumen compara la última medición con la anterior y con la primera de
todo el historial. Si ambas referencias coinciden, se muestra el cambio
una sola vez. El periodo inicial de tres meses filtra la gráfica y el
historial. Con dos o más mediciones en el periodo, toca un punto para
consultarlo. Las distancias menores aparecen más arriba.

## Evolución corporal

En **Progreso → Cuerpo**, usa **Añadir altura** para guardar tu altura en
centímetros. Puedes tocarla para modificarla cuando quieras.

Pulsa **Registrar medición** para anotar el peso en kg, el perímetro de
cintura en cm o ambos. La fecha inicial es hoy. Puedes elegir un día anterior
y usar coma o punto decimal. Si completas una fecha en dos momentos del
día, deja vacío el campo que ya registraste para conservarlo.

El resumen muestra la última fecha y el cambio respecto a la medición
anterior y la primera de cada métrica. Elige **Peso** o **Cintura** para
ver su evolución. La gráfica aparece a partir de dos mediciones y omite
los días sin ese dato. Toca un punto para consultar la fecha y el valor.
El periodo inicial de tres meses filtra la gráfica y el historial.
El menú de tres puntos permite editar o eliminar una medición. Para quitar
solo un valor, bórralo al editar y confirma la eliminación.

## Progreso de fuerza

En **Hoy**, abre el ejercicio, escribe el peso y las repeticiones o segundos
y marca la serie. **Progreso → Fuerza** usa las series confirmadas hasta hoy. Las
sugerencias, las series pendientes y las marcas rápidas quedan fuera.

Busca el ejercicio por nombre. Si cambiaste el método de carga, la medición
o el trabajo por lado o pierna, elige la modalidad que quieres consultar.
La última sesión se compara con la anterior de la misma modalidad.

- Para cargas externas se muestra la serie de mayor peso. En ejercicios
  asistidos se toma la menor asistencia. Si hay empate, se elige la serie
  con más repeticiones. Se respeta el peso por mancuerna o la carga adicional.
- Para series por tiempo se muestran los segundos máximos. Para peso
  corporal o sesiones sin carga anotada se usan las repeticiones máximas.
  Un peso de cero sigue siendo una carga registrada.
- La gráfica usa la unidad de la última sesión comparable y convierte
  kg y lb solo para visualizar y comparar. Toca un punto para consultar
  la serie original. La línea aparece cuando hay al menos dos sesiones.

El periodo inicial de tres meses se puede cambiar para filtrar la gráfica
y el historial. Despliega una fecha para revisar todas las series confirmadas
en sus unidades originales. **Ver entrenamiento** permite corregirlas en
la sesión correspondiente. Al volver a **Progreso** se conserva la selección.

## Calendario e historial

Usa las flechas para cambiar de mes. El botón **Hoy** junto al mes selecciona
la fecha actual sin salir del calendario. El borde coral identifica el día
actual y el fondo destaca el día seleccionado.

- **Completado** indica que todos los ejercicios están marcados, ya sea
  directamente o mediante sus series.
- **Parcial** indica que quedan ejercicios pendientes y hay marcas, series
  confirmadas, recorridos o tiempo de entrenamiento. Finalizar el cronómetro conserva
  el progreso real.
- **Sin registro** aparece en entrenamientos pasados sin actividad a partir
  del primer registro real. Editar la planificación o escribir valores de
  series sin confirmarlas no inicia el seguimiento.
- **Descanso** respeta la planificación de cada fecha, incluidos los cambios
  personales. Hoy queda pendiente hasta que haya actividad. En fechas futuras
  se muestra la planificación.

Toca un día para consultar su detalle. **Ver entrenamiento** abre la misma
pantalla donde puedes revisar y corregir marcas y series. En un descanso,
**Ver planificación** permite abrir la fecha para editarla. Al volver a
**Calendario** se conserva la selección y se reflejan los cambios. Consultar
un mes o una fecha no crea sesiones ni inicia temporizadores.

## Cronómetro del entrenamiento

En un día con ejercicios, **Iniciar entrenamiento** aparece bajo el progreso
de hoy. Es opcional y puedes pulsarlo aunque ya hayas marcado ejercicios.
Los descansos entre series cuentan para la duración. **Pausar** y **Reanudar**
permiten excluir las pausas manuales.

El cronómetro conserva su fecha al cambiar de día y continúa al cerrar el
navegador. Si lo dejaste en pausa, seguirá pausado. Desde otra fecha, pulsa
**Volver al entrenamiento** para regresar a la sesión activa.

Puedes **Finalizar** con ejercicios pendientes. Al confirmar, termina el
descanso de esa sesión. Si hay una serie cronometrada por confirmar, puedes
registrarla al cerrar el resumen.

**Ver resumen** muestra la duración, los ejercicios marcados y las series
confirmadas. Si solo usaste marcas rápidas, las series figuran como
**Sin registrar**. Corregir los resultados actualiza el resumen y conserva
la duración. Para seguir entrenando el mismo día, abre los tres puntos del
entrenamiento y elige **Reanudar entrenamiento**. El tiempo entre el cierre
y la reanudación queda fuera del total.

## Registrar series

Toca un ejercicio con flecha para anotar repeticiones o segundos. Solo se
abre uno a la vez. Si ya tienes series confirmadas, verás la última sesión
compatible anterior a esa fecha. Los números atenuados son sugerencias.
Sin historial, se propone el máximo planificado y el peso queda vacío.

Al desplegar el ejercicio, la página se desplaza solo si hace falta para
mostrar el registro. Con el panel abierto, el recuento de series confirmadas
aparece sobre sus círculos. Al cerrarlo, el avance parcial se muestra junto
al objetivo. Con el teclado abierto, el campo activo se mantiene a la vista
y los ajustes de valor quedan junto a las series cuando hay espacio.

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

## Descansos y temporizadores

Al confirmar una serie de hoy, el descanso empieza si aún quedan series
pendientes del ejercicio, incluidas las adicionales. La marca rápida del
ejercicio y los cambios en otras fechas mantienen su funcionamiento habitual.
Puedes pausar, continuar, sumar o restar 15 segundos u omitir el descanso
sin aviso. Los ajustes de 15 segundos solo afectan a la cuenta actual.

- Toca el método de carga en las series para cambiar el descanso de ese
  ejercicio o desactivar los descansos automáticos para todos. El valor
  inicial es de 90 segundos en fuerza y de 60 en series por tiempo,
  estabilidad y abdomen. También puedes elegir un tiempo personalizado.
- En una serie por tiempo, ajusta los segundos y toca el reloj de su fila.
  Al vencer el tiempo o pulsar **Finalizar**, puedes corregir los segundos
  antes de **Confirmar serie**. Para trabajar ambos lados o piernas, repite
  la cuenta del otro lado y confirma una sola vez.
- En ejercicios por minutos, abre los tres puntos y elige **Iniciar
  temporizador**. Si hay un rango, elige la duración. Puedes abrir el vídeo
  durante la cuenta. El ejercicio queda pendiente hasta que lo marques.

Hay una sola cuenta a la vez. Un ejercicio sustituye el descanso y tiene
prioridad si registras otra serie mientras tanto. La barra conserva su
fecha de origen al cambiar de día. La cuenta se recupera al recargar y
se recalcula con la hora real al volver a la aplicación.

Los avisos se ajustan en el panel de series o al preparar una cuenta por
minutos. La vibración empieza activada y el sonido desactivado. El navegador
puede exigir una interacción para habilitar el audio. Si Android suspende
la pestaña o bloquea la pantalla, el aviso puede retrasarse o no emitirse.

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
- En una modalidad alternativa, **Esta y futuras ocasiones** guarda los
  cambios para esa modalidad del mismo día de la semana. Por ejemplo, el
  próximo lunes se abrirá en Gimnasio y, al elegir Casa con pesas, se usará
  tu versión de Torso A. Las fechas con una copia propia la conservan.
- **Este viernes y los siguientes** guarda la sesión elegida y actualiza la
  plantilla habitual para los viernes siguientes sin sesión propia. El día se adapta
  a la fecha seleccionada. Si ya programaste otro cambio posterior, el
  diálogo muestra cuándo entrará en vigor.

Estas opciones conservan las marcas de los ejercicios que siguen en la sesión.
La aplicación conserva las series compatibles y pide confirmación antes de
quitar marcas o datos registrados. **Cancelar** en el diálogo permite volver
al borrador.

### Descansos y entrenamientos nuevos

En un día de descanso, abre los tres puntos y elige **Crear entrenamiento**.
Ponle un nombre y agrega al menos un ejercicio antes de guardar.

Para descansar un día de entrenamiento, selecciona **Convertir en descanso**
en el editor. Desde una modalidad alternativa el descanso se aplica solo
a esa fecha. Para programarlo cada semana, usa la modalidad habitual.
Revisa el borrador y elige el alcance al guardar. Si ya tienes
marcas, series, recorridos o tiempo registrado, **Desde la próxima semana** conserva la sesión actual y su progreso.
Si ya hay una versión programada para esa misma semana, se respeta.

### Copiar un entrenamiento

En el menú del descanso o del editor, elige **Copiar entrenamiento de otro
día**. Busca la fecha de origen por semana o con **Ir a fecha**. Revisa la
vista previa y pulsa **Usar copia**. Puedes ajustar la copia antes de guardar.

La copia conserva los ejercicios y sus vídeos. Las marcas, los resultados
y la duración se quedan en su fecha. Puedes conservar también el vídeo general. Su referencia
se guarda al confirmar los cambios y comparte el archivo local sin duplicarlo.

### Recuperar una rutina

En los tres puntos del editor puedes sustituir el borrador y revisarlo antes
de guardar. En una modalidad alternativa, las dos acciones recuperan la
plantilla personalizada o la original de esa modalidad para la fecha.
Usa el selector de Hoy para cambiar de modalidad.

- **Recuperar rutina habitual** carga la plantilla semanal vigente en esa
  fecha. Para deshacer una excepción, elige **Solo esta fecha** después de
  recuperarla. Si no hay progreso, la fecha volverá a seguir la plantilla
  hasta la primera marca, el registro de una serie, un recorrido o el inicio del cronómetro.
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

La versión 10 de `PewterFitDB` añade `modeTemplates`, con versiones por día
de la semana, modalidad y fecha de inicio. La migración no reescribe las
sesiones ni las plantillas semanales existentes. Las copias de modalidades
inactivas contienen solo la rutina. El calendario y las gráficas consultan
los resultados de la sesión activa de cada fecha.

La versión 9 añadió `bodyMeasurements` para el peso y la
cintura, con un único registro por fecha local, y `bodySettings` para
la altura. Conserva las tablas y los datos anteriores, incluidas las
mediciones de flexibilidad en `flexibilityMeasurements`. Las mediciones
se guardan en el dispositivo y son independientes de los entrenamientos.

Pewter Fit guarda en IndexedDB mediante Dexie.js las sesiones, las versiones
semanales, los resultados por fecha y ejercicio, las preferencias de carga,
descanso y avisos y el temporizador activo. La cuenta se guarda al cambiar
de estado y queda fuera de las plantillas y copias de rutina.
Abrir el registro no crea una sesión. La rutina de una fecha queda fijada al
iniciar el cronómetro o un recorrido, marcar un ejercicio o introducir el primer valor.
El cronómetro se guarda con la sesión al iniciar, pausar, reanudar y finalizar.
Desmarcar todos los ejercicios conserva la sesión.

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

Node.js 22.12 o superior y npm. Se usaron Node 22.20.0 y npm 10.9.3.
Si usas NVM, ejecuta `nvm use` desde la raíz para seleccionar la rama
indicada en `.nvmrc`.

## Instalación y ejecución web local

Desde la raíz del proyecto, instala las dependencias y arranca Vite.

```bash
npm ci
npm run dev
```

Usa siempre <http://127.0.0.1:5173/>. IndexedDB separa los datos por origen,
por lo que `localhost` u otro puerto tendrían un almacenamiento distinto.
Si el servidor del proyecto ya está activo, utiliza esa misma dirección.
Si el puerto está ocupado, Vite informa del conflicto y no cambia de puerto.
Para abrir la web necesitas el servidor local. La PWA queda aplazada
indefinidamente. La APK lleva los recursos web integrados.

## Compilación web

`node --test tests/workoutModes.test.mjs` comprueba las rutinas, la
conservación del progreso compatible y los formatos de respaldo sin abrir
la base de datos del usuario.

```bash
npm run build
```

El comando comprueba los tipos y genera los archivos de la aplicación en
`dist/`.

## Android

La APK incluye los archivos de `dist/` y los ejecuta en el WebView del
teléfono. Puedes entrenar sin conexión y con el computador apagado.
YouTube requiere internet. La reproducción de archivos locales depende de
los formatos que admita el dispositivo. Los avisos de temporizadores pueden
retrasarse si Android suspende la aplicación.

### GPS, permisos y privacidad

El [plugin local de Capacitor](https://capacitorjs.com/docs/v8/android/custom-code)
`CardioPlugin` inicia `CardioService` por petición del usuario con la app visible.
Este [servicio de primer plano de ubicación](https://developer.android.com/develop/background-work/services/fgs/service-types#location)
usa `FOREGROUND_SERVICE` y `FOREGROUND_SERVICE_LOCATION`. Solicita ubicación
aproximada y precisa juntas (`ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION`).
Los trayectos cortos requieren ubicación precisa. Si solo concedes la aproximada,
puedes abrir los ajustes o registrar manualmente. La app no solicita
`ACCESS_BACKGROUND_LOCATION`. En Android 13 y posteriores, `POST_NOTIFICATIONS`
permite mostrar los controles en la notificación. Si la desactivas, utiliza
los controles de la app. La web solo ofrece el registro manual.

El servicio utiliza `LocationManager.GPS_PROVIDER`, `Location.distanceTo()`
y el reloj monotónico de Android. Solicita posiciones cada tres segundos
y filtra ruido, saltos y lecturas antiguas o imprecisas. La señal puede
degradarse bajo techo o entre edificios. Una pérdida prolongada de señal
puede reducir la distancia medida. El tiempo sigue corriendo hasta que
pauses o finalices el recorrido.

La posición de referencia solo vive en memoria. Los datos de recuperación
en preferencias privadas de Android contienen identificadores, actividad,
estado, distancia y tiempos. No se almacenan coordenadas ni se envían a
servidores. Al guardar, Dexie registra el resultado en `cardioRecords`
de `PewterFitDB` y actualiza la sesión en una sola transacción.
El identificador evita duplicados si se interrumpe la confirmación nativa.
El resultado queda pendiente hasta que se guarde o se confirme su descarte.

El servicio toma las mediciones independientemente del WebView. Si Android
termina el proceso o se revoca el permiso, al volver se puede revisar el
último registro parcial disponible. El GPS no se reinicia automáticamente.
La precisión y la continuidad con la pantalla bloqueada requieren una prueba
en el teléfono.

### Entorno de compilación

- [Capacitor 8](https://capacitorjs.com/docs/v8/updating/8-0) con Core,
  CLI y Android 8.7.2. El plugin App 8.1.3 gestiona el gesto Atrás.
- JDK 21 (Temurin 21.0.13.1 en esta compilación), Gradle Wrapper 8.14.3
  y Android Gradle Plugin 8.13.0. Usa `JAVA_HOME` para elegir el JDK.
- Android SDK Platform 36, Build Tools 35.0.0 y Platform Tools 37.0.3.
  El script usa `ANDROID_HOME`, `ANDROID_SDK_ROOT` o `$HOME/Android/Sdk`.
  El proyecto compila para API 36 con mínimo API 24. Mantén Android
  System WebView actualizado.
- Android Studio Otter 2025.2.1 o posterior para abrir el proyecto en
  el IDE. La compilación desde la terminal utiliza el SDK y el JDK.

### Generar y actualizar la Release

Desde la raíz del proyecto en Ubuntu, con el entorno anterior y la firma
original disponible, ejecuta estos comandos. La primera compilación necesita
internet para obtener las dependencias.

```bash
npm ci
npm run android:release
```

El proceso compila TypeScript y Vite, sincroniza Capacitor, ejecuta
`assembleRelease` y verifica el certificado con `apksigner`. Comprueba con
`aapt` el identificador, la versión y que la APK no sea depurable. Conserva
el original en `android/app/build/outputs/apk/release/app-release.apk` y
copia el instalador verificado a `releases/PewterFit-1.1.0.apk`.

Para instalar por USB, autoriza el computador en el teléfono y ejecuta
`npm run android:install:release`. El comando genera y verifica la APK,
comprueba la firma de la instalación existente y, si es compatible o no hay
instalación, utiliza `adb install -r` y abre la aplicación. Si hay varios
dispositivos, usa `adb devices` y `npm run android:install:release -- SERIAL`.
Una firma incompatible detiene el proceso. Nunca se desinstala automáticamente.

Para una versión posterior, actualiza la versión de npm y su lockfile
(por ejemplo, `npm version patch --no-git-tag-version`). Gradle lee
`versionName` de `package.json`. Incrementa también `versionCode` en
`android/app/build.gradle` por encima de todos los códigos anteriores.
Mantén `lat.camiska.pewterfit` y la [misma firma de Android](https://developer.android.com/studio/publish/app-signing).
Haz una copia de seguridad antes de actualizar y conserva los datos de la aplicación.

El WebView utiliza IndexedDB en el origen interno estable `https://localhost`.
Capacitor sirve los recursos dentro de la aplicación. La web del computador
y Android mantienen bases de datos independientes, sin sincronización.
Los datos y vídeos personales quedan fuera del APK.

### Respaldo y recuperación de la firma

La Release utiliza el alias `pewterfit` y una clave RSA de 4096 bits.
La huella SHA-256 pública del certificado se conserva en
[`android/release-cert.sha256`](android/release-cert.sha256).
Gradle rechaza una clave distinta o unas credenciales ausentes.

Respalda juntos los dos archivos originales en un medio externo cifrado,
desconectado y bajo tu control. Guarda la contraseña del medio por separado
en un gestor de contraseñas. Comprueba que puedes leer la copia cifrada.

- `~/.android/pewter-fit/pewter-fit-release.jks` contiene la clave privada.
- `~/.android/pewter-fit/signing.properties` contiene las dos contraseñas.

Las copias JSON y ZIP de la aplicación no incluyen la firma. No subas estos
archivos a Git ni muestres las contraseñas en comandos o registros.

Al cambiar de equipo o reinstalar Linux, recupera el repositorio y las
herramientas indicadas arriba. Crea el directorio con permisos `700` y
restaura ambos archivos desde el medio cifrado con permisos `600`, bajo
tu usuario. Conserva los nombres y rutas originales, sin sobrescribir
archivos que ya existan. Ejecuta `npm ci` y `npm run android:release`
para comprobar la identidad antes de actualizar. Si falta la clave o sus
contraseñas, recupera el respaldo original. Una clave nueva con el mismo
alias no permite actualizar la instalación existente.

### Comandos de desarrollo

| Comando | Resultado |
| --- | --- |
| `npm run android:sync` | Compila la web y sincroniza los recursos y plugins con Capacitor. |
| `npm run android:apk` | Genera la APK de pruebas en `releases/PewterFit-debug.apk`. |
| `npm run android:open` | Abre Android Studio. Puedes indicar su ruta con `CAPACITOR_ANDROID_STUDIO_PATH`. |
| `npm run android:install` | Instala la APK debug mediante ADB en un dispositivo de pruebas compatible. |

Consulta las [fases del proyecto](docs/ROADMAP.md).
