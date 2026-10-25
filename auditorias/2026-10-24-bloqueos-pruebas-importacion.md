# Validación pendiente — importación RG-CL-001

Revisión de 24-10-2026:

1. La propuesta de reglas del PR #11 no ha sido probada contra el emulador, y no debe publicarse sin ello.
2. El repositorio `main` no incluye el importador nuevo ni `tests/fixtures/rg001_57_documentos.json` (57 documentos del Excel); el ZIP más reciente sí incluye estos componentes y pruebas adicionales.
3. El `package.json` de `main` no declara `@firebase/rules-unit-testing`, `firebase` ni `firebase-tools`, requeridos para ejecutar `tests/reception-import-rules-test.mjs` tal como está.
4. Una prueba de sintaxis no sustituye una prueba de reglas en emulador. Las reglas del PR #11 fueron construidas como propuesta mínima, pero las reglas de los ZIP actuales tienen más condiciones de identidad y trazabilidad; copiar las primeras a producción sería regresivo.
5. En este entorno se intentó instalar dependencias para pruebas y no completó antes del tiempo límite. No se ha podido verificar el conjunto completo con emulador.

**Decisión de seguridad:** mantener el PR #11 como borrador, sin fusionar. La reparación segura exige portar de forma controlada el importador reciente, sus fixtures y reglas actuales a una única rama, y ejecutar el emulador antes de cualquier despliegue.

**No hay cambios en producción y los 57 registros permanecen pendientes.**
