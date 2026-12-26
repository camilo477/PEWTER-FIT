# Fases de Pewter Fit

La rutina semanal se repite indefinidamente, sin un límite obligatorio de
12 semanas. Los cambios pueden limitarse a una fecha o aplicarse al mismo
día de la semana desde esa fecha. Cada versión conserva su fecha de inicio.
Las sesiones guardadas mantienen su rutina y su progreso aunque se modifique
la plantilla semanal.

- [x] 01. Base del proyecto y diseño de Hoy.
- [x] 02. Rutina semanal completa y navegación entre días.
- [x] 03. Checklist persistente y almacenamiento local.
- [x] 03B. Vídeos opcionales de YouTube o del dispositivo y una sola marca de flexibilidad en todas las fechas.
- [x] 04A. Editor de ejercicios de una sesión.
- [x] 04B. Cambios por fecha, versiones de plantillas semanales y recuperación de rutinas.
- [x] 04C. Personalización de entrenamientos completos, copias entre fechas y días de descanso.
- [x] 05A. Registro opcional de pesos, repeticiones y segundos por serie con sugerencias de la sesión anterior.
- [x] 05B.1. Descansos automáticos y temporizadores de ejercicios.
- [x] 05B.2. Cronómetro general y resumen del entrenamiento.
- [x] 06. Calendario mensual e historial de entrenamientos.
- [x] 07A. Evolución de fuerza y pesos levantados.
- [x] 07B.1. Integración Android mediante Capacitor y APK.
- [x] 07B.2. GPS nativo y seguimiento en segundo plano en Android, con registro manual en web y Android.
- [x] 07B.3. Historial y evolución de cardio por actividad y periodo.
- [x] 07C. Seguimiento de flexibilidad con mediciones de alcance hacia los pies.
- [x] 07D. Evolución corporal con altura editable, peso y perímetro de cintura.
- [x] 08A. Exportación y restauración de datos mediante JSON local en web y Android.
- [x] 08B. Exportación de vídeos locales en ZIP y restauración aditiva con recuperación automática de las asociaciones del JSON.
- [ ] 08C. PWA y funcionamiento offline de la web (opcional, aplazada indefinidamente).
- [x] 09A. Pulido visual y usabilidad.
- [x] 09A.1. Firma definitiva y generación verificada de la APK Release.
- [x] 09B. Revisión técnica y entrega de Pewter Fit 1.0.0 para uso personal.
- [x] 10. Pewter Fit 1.1.0 con modalidades de entrenamiento por fecha.

## Versión 1.1.0

El selector de **Hoy** permite elegir entre Gimnasio, Casa con pesas y
Casa sin pesas. Las [15 rutinas](RUTINAS.md) mantienen los cinco objetivos
semanales, la flexibilidad y los dos descansos. El miércoles conserva el plan
de casa y parque y admite marcha en el sitio como alternativa al trote.

Cada fecha conserva sus personalizaciones al cambiar de modalidad. El editor
permite reutilizar una alternativa en ocasiones posteriores sin modificar
la modalidad habitual. El esquema 10 de IndexedDB añade las plantillas
alternativas y admite la restauración de JSON del esquema 9.

Se comprobaron con datos aislados la actualización desde 1.0.0, el selector,
la edición, la conservación de progreso compatible, los temporizadores,
el calendario, las gráficas de fuerza, las copias JSON y ZIP y la presentación
a 360 y 412 px. El estado del GPS se simuló. La APK Release tiene código 3
y comparte certificado, identificador y origen interno con la versión anterior.
No había un dispositivo autorizado por ADB para probar la actualización física.

## Cierre de la versión 1.0.0

La primera Release tiene `versionCode` 2. Se verificaron la compilación web,
la APK no depurable, su identificador y la firma. Las comprobaciones de
persistencia y restauración JSON y ZIP usaron un navegador aislado.
Se simularon las posiciones GPS y las respuestas de ADB para comprobar
la protección ante firmas incompatibles.

### Comprobaciones pendientes en el Samsung Galaxy S23 FE

No había un dispositivo conectado por ADB durante la entrega.

- Instalar la Release y abrirla sin conexión. Si hay una versión debug,
  [respaldar y verificar los datos antes de sustituirla](../README.md#instalar-la-versión-personal-en-android).
- Comprobar el selector de archivos Android, la restauración de datos y
  vídeos, la reproducción local y la persistencia al cerrar y volver a abrir.
- Comprobar los permisos de ubicación, el recorrido real con pantalla bloqueada,
  los controles de la notificación y los avisos de temporizadores al volver.

El desarrollo inicial queda cerrado. Cualquier corrección o mejora posterior
requiere una petición expresa del propietario.
