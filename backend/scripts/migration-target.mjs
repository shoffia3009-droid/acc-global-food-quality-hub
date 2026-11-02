import assert from 'node:assert/strict';
// Verified isolated branches in little-butterfly-93755451. The default/main endpoint is intentionally absent.
const endpoints=new Map([
 ['ep-wispy-hall-b5wjak1x','br-green-glitter-b5qv2nyq'],
 ['ep-square-dew-b5d36xzo','br-hidden-math-b5i7ij0w']
]);
export function migrationTarget(url){
 assert.equal(url.protocol,'postgresql:');assert.equal(url.pathname,'/neondb');
 assert.ok(!url.port||url.port==='5432');assert.ok(!url.hash);
 const match=/^(ep-[a-z0-9-]+?)(?:-pooler)?\.c-7\.us-east-2\.aws\.neon\.tech$/.exec(url.hostname);
 const branch=match&&endpoints.get(match[1]);assert.ok(branch,'Refusing an unverified Neon migration endpoint');
 return {project:'little-butterfly-93755451',branch};
}
