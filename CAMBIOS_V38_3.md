# ACSA Quality Hub v38.3 — build 20260929-4

## Correcciones de cierre de evidencia

1. **Piscinas — reintento de fotografías**
   - El evento operativo continúa append-only y no se reenvía después de sincronizarse.
   - Las fotografías locales sin `driveFileId` se reintentan de forma independiente en cada sincronización.
   - Una falla de Drive no bloquea eventos ni descarga de datos.

2. **Compatibilidad histórica — levantamientos y FT**
   - Se reconoce contenido embebido en `url` con formato `data:*;base64,...`, además de `data`, `dataUrl`, URLs web históricas y referencias Drive.
   - El contenido embebido se convierte a `Blob` antes de visualizarse; no se intenta abrir directamente un `data:` histórico.
   - Se conserva compatibilidad con archivos locales de IndexedDB y con `qualityEvidence`.

3. **Identificación de versión**
   - Aplicación y Service Worker: `20260929-4`.

## Arquitectura sin cambios

- Firebase Storage no es dependencia.
- Firestore conserva datos e índice `qualityEvidence`.
- Google Drive institucional es el repositorio remoto de binarios.
- No se modifican RG-CL-004 ni los seis Excel incluidos.
