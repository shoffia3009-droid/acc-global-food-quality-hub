/* Identidad para la revisión independiente de evidencias (h6/h7).
 * Cuentas que pertenecen a UNA misma persona: no pueden revisarse entre sí.
 * DEBE coincidir con personKey() de firestore.rules (lo comprueba tests/review-identity-test.mjs).
 * Este archivo no da permisos a nadie: los roles siguen en usuariosAutorizados. */
export const SAME_PERSON_ACCOUNTS=Object.freeze({
 'cparraguez@acc-globalfood.com':'persona:cristina-parraguez',
 'calidad@chilefood.com':'persona:cristina-parraguez'
});
export const personKey=email=>{const e=String(email||'').trim().toLowerCase();return Object.prototype.hasOwnProperty.call(SAME_PERSON_ACCOUNTS,e)?SAME_PERSON_ACCOUNTS[e]:e};
export const reviewAuthors=rv=>rv?(Array.isArray(rv.autores)?rv.autores:[personKey(rv.por)]):[];