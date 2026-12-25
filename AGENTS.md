# Reglas de desarrollo de Pewter Fit

- El propietario no programará manualmente. Codex es responsable de la implementación completa.
- Trabajar por fases pequeñas e independientes. No implementar fases futuras sin autorización.
- Mantener el diseño visual aprobado, el minimalismo y la experiencia mobile-first.
- Utilizar React, TypeScript, Vite y Tailwind CSS.
- Evitar dependencias y abstracciones innecesarias.
- Mantener actualizado `docs/ROADMAP.md` y conservar un `.gitignore` completo y seguro.
- Nunca subir información personal, secretos, dependencias, compilaciones ni datos locales de entrenamiento.
- Realizar comprobaciones básicas y proporcionadas. Evitar ciclos excesivos de pruebas.
- Realizar commit y push a `main` después de cada fase validada.
- No realizar despliegues externos sin autorización.
- Al finalizar cada fase, iniciar o reutilizar el servidor de desarrollo local y abrir su URL real en el navegador habitual del propietario mediante `xdg-open`.
- Mantener el servidor disponible para la revisión manual.
- Esperar la aprobación del propietario antes de continuar con la siguiente fase.
