# ACSA Quality Hub v38.2 — arquitectura de evidencias

## Objetivo
Corregir los bloqueos de respaldo detectados en v38.1 sin reescribir registros operativos ni depender de Firebase Storage.

## Repositorio de evidencias
- Un único repositorio institucional de Google Drive, configurado mediante `ACSA_DRIVE_ROOT_FOLDER_ID`.
- La app no crea una carpeta personal alternativa si falta la configuración.
- Subcarpetas operativas: Recepciones, Despachos, Piscinas, Vida Útil y Documentos.
- Firestore guarda la asociación en `qualityEvidence`; el binario permanece en Drive.
- `qualityEvidence` es append-only: lectura para usuarios autorizados, creación por Calidad/Jefatura/Administrador, sin edición ni borrado desde el cliente.

## Correcciones
1. Recepciones/Despachos: cada archivo respaldado crea `qualityEvidence` con `entityCollection`, `entityId`, `driveFileId`, autor y metadatos. Otro equipo puede reconstruir la evidencia.
2. Antiduplicación: cada archivo lleva `appProperties.acsaEvidenceKey`; antes de subir se busca una copia previa con la misma clave.
3. Piscinas: el evento sigue siendo append-only. Sus fotos se respaldan después y se vinculan mediante `qualityEvidence`, sin modificar `piscinasEventos`.
4. FT/Requisitos: completar el respaldo ya no reescribe el documento de otra persona. Las reglas limitan edición de Calidad al creador; Jefatura/Administrador pueden intervenir.
5. Compatibilidad: lectura local, referencias Drive, URLs históricas y contenido embebido/base64 cuando exista.
6. Drive compartido: se usa scope Drive para poder trabajar dentro de una carpeta institucional compartida. El usuario debe tener permiso sobre esa carpeta.

## Configuración obligatoria antes de prueba real
En `config.js`, definir `window.ACSA_DRIVE_ROOT_FOLDER_ID` con el ID de la carpeta institucional compartida. No usar la carpeta personal de un operador.

## Publicación
No ejecutar `firebase deploy` directamente durante validación. Primero validar Hosting en entorno de prueba y después publicar reglas de Firestore de forma controlada.

> HISTÓRICO: sustituido por CAMBIOS_V38_3.md.
