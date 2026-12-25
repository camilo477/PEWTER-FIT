# Reglas de desarrollo de Pewter Fit

- El propietario no programará manualmente. Codex es responsable de la implementación completa.
- Trabajar por fases pequeñas e independientes. No implementar fases futuras sin autorización.
- Mantener el diseño visual aprobado, el minimalismo y la experiencia mobile-first.
- Utilizar React, TypeScript, Vite y Tailwind CSS.
- Mantener un único frontend React y la misma lógica para web y Android con Capacitor. Preservar la compatibilidad de ambos entornos.
- Mantener estables el identificador Android `lat.camiska.pewterfit`, el origen interno `https://localhost` y la identidad de firma para las actualizaciones.
- No borrar datos del dispositivo ni desinstalar automáticamente la aplicación. Si la firma no coincide, informar y conservar la instalación actual.
- No subir APK, claves de firma, secretos ni configuraciones locales del SDK al repositorio.
- Reutilizar las herramientas y entornos existentes. En las fases funcionales que requieran revisión en Android, generar una APK actualizada con `npm run android:apk` y hacer comprobaciones proporcionadas.
- Evitar dependencias y abstracciones innecesarias.
- Mantener actualizado `docs/ROADMAP.md` y conservar un `.gitignore` completo y seguro.
- Nunca subir información personal, secretos, dependencias, compilaciones ni datos locales de entrenamiento.
- Realizar comprobaciones básicas y proporcionadas. Evitar ciclos excesivos de pruebas.
- Realizar commit y push a `main` después de cada fase validada.
- No realizar despliegues externos sin autorización.
- Al finalizar cada fase, iniciar o reutilizar el servidor de desarrollo local y abrir su URL real en el navegador habitual del propietario mediante `xdg-open`.
- Mantener el servidor disponible para la revisión manual.
- Esperar la aprobación del propietario antes de continuar con la siguiente fase.
