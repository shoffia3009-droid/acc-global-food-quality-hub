// Compatibility patch for jwks-rsa 4.1.0 requiring ESM-only jose in Vercel.
// Keep jose 6 and upstream validation; refuse unreviewed dependency source.
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
const require=createRequire(import.meta.url);
const root=dirname(require.resolve('jwks-rsa/package.json'));
const hash=value=>createHash('sha256').update(value).digest('hex');
const patches=[
 {file:'src/utils.js',original:'c535773fd798202296e846e7c057f96f631148686194ff2990f0729fa4c1b7af',fixed:'f1ffe481947f3de681f1b37418208dab0968bbbd20eb12a544b5276642f6c9e2',
 transform:s=>s.replace("const jose = require('jose');\n",'').replace('async function retrieveSigningKeys(jwks) {',"async function retrieveSigningKeys(jwks) {\n  const jose = await import('jose');")},
 {file:'src/integrations/passport.js',original:'03557fac70296dda6d19872b1702d2b8f1d4c50d22d3fbcf1fb65f9afa7ddcbb',fixed:'6f071bedf7fb3477670bf2c9bf98944010a0bcd88b269899a064835f8ef8920e',
 transform:s=>s.replace("const jose = require('jose');\n",'').replace('return function secretProvider(req, rawJwtToken, cb) {','return async function secretProvider(req, rawJwtToken, cb) {').replace('    try {\n      decoded = {',"    try {\n      const jose = await import('jose');\n      decoded = {")}
];
for(const patch of patches){
 const file=join(root,patch.file),source=await readFile(file,'utf8');
 if(hash(source)===patch.fixed)continue;
 if(hash(source)!==patch.original)throw new Error('Unreviewed JWKS source: '+patch.file);
 const fixed=patch.transform(source);
 if(hash(fixed)!==patch.fixed)throw new Error('Unexpected JWKS patch output');
 await writeFile(file,fixed);
}
console.log('Verified jwks-rsa async ESM compatibility patches');
