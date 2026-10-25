// Revisión independiente: la lista de cuentas de una misma persona es idéntica en la app y en las reglas.
import assert from 'node:assert/strict';import fs from 'node:fs';
import {SAME_PERSON_ACCOUNTS,personKey,reviewAuthors} from '../review-identity.js';
const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const fn=rules.slice(rules.indexOf('function personKey(email)'),rules.indexOf('}',rules.indexOf('function personKey(email)')));
const ruleEmails=[...fn.matchAll(/'([^']+@[^']+)'/g)].map(m=>m[1]).sort();
assert.deepEqual(ruleEmails,Object.keys(SAME_PERSON_ACCOUNTS).sort(),'mismas cuentas en firestore.rules y review-identity.js');
assert.match(fn,/'persona:cristina-parraguez'/);
assert.equal(personKey(' CALIDAD@chilefood.com '),'persona:cristina-parraguez');
assert.equal(personKey('cparraguez@acc-globalfood.com'),personKey('calidad@chilefood.com'));
assert.equal(personKey('otra@x.cl'),'otra@x.cl');assert.equal(personKey('__proto__'),'__proto__');
assert.deepEqual(reviewAuthors({por:'calidad@chilefood.com'}),['persona:cristina-parraguez'],'revisiones antiguas sin lista de autoras');
assert.deepEqual(reviewAuthors({por:'a@x',autores:['a@x','b@x']}),['a@x','b@x']);
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
assert.match(app,/import \{personKey,reviewAuthors\} from '\.\/review-identity\.js'/);
assert.match(rules,/function independentEvidenceReviewOk\(\)[\s\S]*!\(me in beforeAuthors\)/,'el cierre exige que la revisora no sea autora');
console.log('Revisión independiente: cuentas de la misma persona sincronizadas entre app y reglas.');