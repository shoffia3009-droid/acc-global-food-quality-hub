# Auditoría de Recepciones y Firestore — 24-10-2026

## Hallazgo comprobado en GitHub (rama main)

- `firestore.rules` **no contiene** reglas para `receptionAnalyses` ni `receptionImports`.
- La última regla es `match /{document=**} { allow read, write: if false; }`. Por tanto, **si estas mismas reglas están desplegadas**, toda operación cliente hacia esas dos colecciones es rechazada.
- `app.js` de esta rama tampoco contiene referencias a `receptionAnalyses`, `receptionImports` ni `logImport`. Este repositorio **no incluye el flujo reciente de importación de los 57 análisis**, que existe en las versiones ZIP de la conversación.
- El `package.json` de GitHub solo tiene un comando de prueba: `node tests/modules-test.mjs`; tampoco incluye `diagnosticar:permisos`.

## Alcance de la conclusión

Este hallazgo explica por qué **una aplicación que use el importador nuevo con estas reglas** recibiría `permission-denied`. **No demuestra** que las reglas de `main` sean exactamente las que están desplegadas en producción. El endpoint Firebase Rules respondió HTTP 403 al consultar el release; la captura posterior mostró un bloqueo de quota project en las credenciales locales, no una lectura exitosa del release.

No modificar `main` ni publicar estas reglas sin cotejarlas con el ruleset activo y recuperar primero el código actualizado del importador. No solucionar el problema abriendo permisos indiscriminados.

## Plan de corrección mínima

1. Incorporar a una rama de trabajo la versión **actualizada y verificada** del importador RG-CL-001 y RG-CL-063; revisar `schemaVersion`, IDs, campos de auditoría y `serverTimestamp()`.
2. Crear reglas **específicas** para `receptionAnalyses` y `receptionImports` con permisos mínimos, validación de estructura e identidad, sin alterar los demás `match`.
3. Ejecutar Firebase Emulator Suite con perfiles administrador, calidad, consulta, inactivo y sin sesión. Probar creación, lectura, actualizaciones protegidas, colisiones y duplicados.
4. Consultar y comparar el ruleset activo mediante Firebase Rules API (con proyecto de cuota configurado en la misma solicitud).
5. Con copia de respaldo y autorización explícita, publicar solo el componente corregido. Reintentar los 57 registros únicamente después de verificar lectura y escritura, evitando duplicados.

## Estado
- **Confirmado:** falta de rutas y del importador en el `main` del repositorio.
- **Pendiente:** cotejo con el proyecto ZIP actualizado y reglas actualmente desplegadas.
- **Producción:** sin cambios; no se han importado los 57 registros.
