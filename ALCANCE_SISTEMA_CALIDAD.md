# Sistema de gestión de calidad ACSA

Acuerdo del 23 de septiembre de 2026: continuar la aplicación existente
hacia un sistema completo de calidad, tomando Virtum como referencia.
La referencia no implica que se haya verificado o copiado su funcionalidad.

## Base transversal

- Mismo proyecto Firebase `recepciones-despachos`.
- Usuarios con nombre real, roles y permisos por función.
- Historial de cambios: quién, cuándo, cambio y motivo.
- Anulación con motivo; conservación de registros y evidencias.
- Estados, responsables, fechas de compromiso y alertas.
- Respaldo verificable y recuperación entre equipos.
- PDF/Excel institucionales con logo ACSA.

## Módulos previstos

| Módulo | Alcance a desarrollar o completar |
|---|---|
| Recepciones y Despachos | RG-CL-004 fiel, nacionales, exportaciones e importaciones, lotes, evidencia y liberación |
| Vida Útil | MP/PT/Recepciones, etiquetas, alertas, requisitos de clientes y autorizaciones |
| AQL | Módulo independiente, planes de muestreo e historial; validación técnica pendiente |
| Procesos | Piscinas, revisión diaria, Sulfitado, Marrasquinos, trabajo sin conexión y texto para WhatsApp |
| Proveedores | Evaluaciones, documentación vigente, vencimientos, reclamos y bloqueos |
| Documentos | Documentos controlados, versiones, revisiones, aprobaciones y distribución |
| Reclamos y acciones correctivas | Investigación, causa raíz, acciones, responsables, plazos y eficacia |
| Trazabilidad | Relación entre recepción, lote, proceso, despacho y cliente; bloqueo y retiro |
| Auditorías | Programación, hallazgos, evidencias y seguimiento |
| Indicadores | Pendientes, vencimientos, desviaciones y seguimiento por área |

Esta tabla es el alcance del desarrollo, no un inventario de funciones ya
terminadas. La versión recuperada tiene módulos parciales; su presencia en
el menú no acredita que todos sus flujos estén operativos.

## Orden de avance

1. Verificar en el proyecto real las correcciones de guardado y PDF; completar
   respaldo de fotos, recuperación offline y pruebas entre equipos.
2. Consolidar usuarios, permisos, estados e historial de cambios. Revisar
   aislamiento de borradores y datos locales en equipos compartidos.
3. Completar Recepciones/Despachos, Vida Útil y AQL, conservando formatos.
4. Integrar Procesos y Proveedores.
5. Incorporar documentos controlados, reclamos, acciones correctivas y auditorías.
6. Unificar trazabilidad e indicadores.

## Pendientes identificados en el código

- El OCR de etiquetas de despacho no extrae campos; el botón actual solicita
  completarlos. No anunciarlo como lectura automática operativa.
- La aprobación con controles pendientes necesita permisos y un flujo formal.
- La selección de planes AQL necesita revisión técnica contra la tabla autorizada.
- Las reglas de Firestore y los accesos Google/Drive requieren prueba real.
- La sincronización automática de fotos pendientes aún debe implementarse.
- No se ha verificado fidelidad visual exacta del PDF al formato oficial.
