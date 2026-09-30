ACSA — BASE DEL SISTEMA DE GESTIÓN DE CALIDAD
Actualización: 23-09-2026

OBJETIVO ACORDADO
Evolucionar la aplicación existente a un sistema integral de calidad,
tomando Virtum como referencia. Recepciones y Despachos es uno de sus
módulos. Mantener Firebase recepciones-despachos, los registros existentes,
el logo ACSA y el formulario RG-CL-004.

CORRECCIONES DE ESTA ENTREGA
- Guardado de exportación: eliminado el error de reasignación de constante.
- Registros nuevos: cola persistente en IndexedDB, ligada al usuario creador.
- Reintento de datos al recuperar conexión, iniciar sesión y cada 30 segundos.
- El registro queda pendiente hasta que Firebase confirma la escritura.
- Un permiso rechazado no elimina el registro pendiente.
- Los datos remotos no reemplazan registros locales pendientes.
- Doble pulsación de Guardar bloqueada durante el guardado.
- Validación de producto, lote, cantidades positivas y fechas por ítem.
- Motivo obligatorio cuando un despacho se guarda como Anulado.
- Control de pesos incluido en borradores y restauración de tipo de despacho.
- PDF y Excel generados: copia local del archivo y descarga desde historial.
- PDF de recepción: nombre y clasificación correspondientes a recepción.
- Fotografías de recepción en IndexedDB, evitando incluir imágenes completas
  dentro del documento enviado a Firestore.
- Caché de aplicación y bibliotecas básicas para apertura sin conexión.
- Nombre del usuario registrado cuando su perfil Firebase lo proporciona.

USO SIN CONEXIÓN
Se requiere abrir previamente la versión publicada con conexión e iniciar
sesión en ese equipo. La instalación del caché debe completarse. Conservar
la sesión abierta. La primera autenticación requiere internet.
OCR, correo y Drive siguen requiriendo conexión. La cola de esta entrega
cubre Recepciones/Despachos y metadatos de documentos generados; otros módulos
requieren su propia integración antes de anunciar soporte offline completo.

FOTOGRAFÍAS Y ARCHIVOS
Las fotografías y los archivos locales NO equivalen a un respaldo remoto.
La interfaz lo indica. Drive requiere autorización vigente. El reintento de
esta entrega sincroniza DATOS, no sube automáticamente fotos pendientes.
No borrar datos del navegador ni cambiar de equipo antes de respaldar las
fotografías. El historial de otro equipo puede contener metadatos sin archivo.
No se habilitó un plan de pago ni se cambiaron reglas Firebase.

VALIDACIÓN REALIZADA
- Sintaxis JavaScript.
- Pruebas automatizadas de funciones: guardado sin conexión, atribución al
  usuario, cantidades/fechas, anulación, rechazo de permisos, reintento y
  error de almacenamiento local. Dependencias Firebase simuladas.
PENDIENTE: prueba de navegador, instalación offline, PDF visual, cámara,
reglas reales, permisos y sincronización entre equipos. Esta entrega no
está publicada ni validada de extremo a extremo en producción.

PUBLICACIÓN EN EL MISMO PROYECTO
Desde esta carpeta, con Firebase CLI autenticado:
firebase deploy --only hosting --project recepciones-despachos
No ejecutar una publicación general de reglas o servicios.
Mantener copia de la versión previa para revertir si es necesario.

ALCANCE INTEGRAL Y PENDIENTES
Ver ALCANCE_SISTEMA_CALIDAD.md. El sistema integral aún no está implementado.
