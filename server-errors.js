/* Mensajes del servidor en español claro (16-11-2026).
 * El servidor responde en inglés técnico («Protected analysis authorship»). Aquí cada respuesta se traduce a
 * QUÉ PASÓ y QUÉ HACER. El texto original se conserva en error.serverMessage para soporte y para el registro de errores.
 */
const SOPORTE='Si se repite, avise a soporte con la hora y el lote.';
const RECARGAR='Recargue la página (Ctrl+F5) y vuelva a intentarlo.';
// [patrón, qué pasó, qué hacer]. El primer patrón que coincide gana.
const TABLE=[
 [/^Document version conflict|^Concurrent document conflict|^Record revision conflict/,'Otra persona (u otra pestaña) guardó este registro al mismo tiempo.',RECARGAR],
 [/^Protected analysis authorship|^Protected author metadata|^Protected record field/,'El servidor no aceptó actualizar un registro que ya existía (sus datos de autoría no coinciden).',RECARGAR+' '+SOPORTE],
 [/^Analysis (actor|author) mismatch/,'El correo de la sesión no coincide con el del registro.','Cierre sesión, vuelva a entrar y reintente.'],
 [/^Invalid reception analysis/,'La hoja no tiene un N° de recepción (3 a 8 dígitos) o una fecha válida.','Corrija el N° de recepción (G14) o la fecha (B14) en el Excel y vuelva a importarlo.'],
 [/^Immutable source manifest required|^Immutable import manifest required/,'El respaldo de este Excel ya estaba registrado con otros datos.','Vuelva a importar el archivo; si sigue, guárdelo con otro nombre.'],
 [/^Read-only role|^Collection not authorized|^Collection is not writable|^Solo Calidad o Administrador/,'Su perfil no tiene permiso para esta acción.','Pida a una Administradora que le asigne el perfil Control de Calidad.'],
 [/^Profile not authorized|^Authorized email required|^No autorizado/,'Su cuenta no está autorizada en el servidor.','Pida a una Administradora que revise su perfil en Usuarios.'],
 [/^Missing bearer token/,'La sesión expiró.','Vuelva a iniciar sesión.'],
 [/^Administrator required|^Only Administrator|^Solo Administrador|^Annulment requires/,'Esta acción solo la puede hacer una Administradora.','Pídasela a una Administradora.'],
 [/^Official forms are saved as drafts/,'Los formularios oficiales RG-CL-001/063 se guardan como borrador «Pendiente».','Guarde como Pendiente y apruebe después desde la revisión.'],
 [/^Invalid state transition/,'Ese cambio de estado no está permitido desde el estado actual.','Revise el estado del registro antes de cambiarlo.'],
 [/^Closed records are immutable|^Closed record files are immutable/,'El registro está cerrado (Despachado o Anulado) y no se puede modificar.','Cree un registro de corrección.'],
 [/^Missing reception (\w+)/,m=>`Falta el campo «${m[1]}» de la recepción.`,'Complételo y vuelva a guardar.'],
 [/^Missing (dispatch|retail|claim) (\w+)/,m=>`Falta el campo «${m[2]}».`,'Complételo y vuelva a guardar.'],
 [/^Document exceeds 1 MiB|^Payload too large/,'El registro es demasiado grande para guardarlo de una vez.','Adjunte las fotos o archivos por separado.'],
 [/^Invalid file metadata|^Files are not supported/,'El tipo o tamaño del archivo no se acepta (máximo 20 MB).','Use .xlsx, .pdf, .docx o imágenes de menos de 20 MB.'],
 [/^File (digest|integrity) mismatch|^File part size|^File parts missing/,'El archivo llegó incompleto al servidor.','Vuelva a subirlo con una conexión estable.'],
 [/^File parent (not found|owner required)/,'El archivo no se pudo vincular a su registro.','Guarde primero el registro y luego adjunte el archivo.'],
 [/^Insufficient remaining shelf life/,'El producto no cumple la vida útil mínima exigida.','Revise las fechas o solicite la excepción autorizada.'],
 [/^Internal server error/,'El servidor tuvo un error interno.','Espere un minuto y reintente. '+SOPORTE],
];
const BY_STATUS={0:['No hay conexión con el servidor.','Revise internet y reintente.'],401:['La sesión expiró.','Vuelva a iniciar sesión.'],403:['El servidor rechazó la acción por permisos.',SOPORTE],404:['El servidor no encontró lo solicitado.',SOPORTE],409:['Hubo un conflicto con datos guardados recién.',RECARGAR],413:['El envío es demasiado grande.','Divida el archivo o adjunte por separado.'],429:['Demasiadas solicitudes seguidas.','Espere un momento y reintente.'],500:['El servidor tuvo un error interno.','Espere un minuto y reintente.'],502:['El servidor no respondió.','Espere un minuto y reintente.'],503:['El servidor no está disponible.','Espere un minuto y reintente.'],504:['El servidor tardó demasiado.','Espere un minuto y reintente.']};
/** Devuelve {que, hacer, texto} en español para un mensaje y código HTTP del servidor. */
export function explainServerError(message,status){
 const raw=String(message||'').trim();
 for(const [re,what,todo] of TABLE){const m=raw.match(re);if(m){const que=typeof what==='function'?what(m):what;return {que,hacer:todo,texto:`${que} ${todo}`}}}
 // Mensajes que ya vienen en español desde el servidor se respetan tal cual.
 if(raw&&/[áéíóúñ¿¡]|^(No |El |La |Los |Las |Falta|Debe|Sin )/i.test(raw))return {que:raw,hacer:'',texto:raw};
 const [que,hacer]=BY_STATUS[status]||[`No fue posible completar la operación (código ${status||'?'}).`,SOPORTE];
 return {que,hacer,texto:`${que} ${hacer}`};
}
