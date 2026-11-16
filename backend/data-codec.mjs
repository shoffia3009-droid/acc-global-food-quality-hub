export const timestamp=value=>({__acsaTimestamp:value});
export function decodeFirestoreValue(value){
 if('nullValue' in value)return null;
 if('booleanValue' in value)return value.booleanValue;
 if('stringValue' in value)return value.stringValue;
 if('integerValue' in value){const n=Number(value.integerValue);return Number.isSafeInteger(n)?n:value.integerValue;}
 if('doubleValue' in value){if(typeof value.doubleValue!=='number'||!Number.isFinite(value.doubleValue))return {__acsaDouble:String(value.doubleValue)};return value.doubleValue;}
 if('timestampValue' in value)return timestamp(value.timestampValue);
 if('bytesValue' in value)return {__acsaBytes:value.bytesValue};
 if('referenceValue' in value)return {__acsaReference:value.referenceValue};
 if('geoPointValue' in value)return {__acsaGeoPoint:value.geoPointValue};
 if('arrayValue' in value)return (value.arrayValue.values||[]).map(decodeFirestoreValue);
 if('mapValue' in value)return Object.fromEntries(Object.entries(value.mapValue.fields||{}).map(([k,v])=>[k,decodeFirestoreValue(v)]));
 throw new Error('Unsupported Firestore value');
}
export function decodeFirestoreDocument(doc){return Object.fromEntries(Object.entries(doc.fields||{}).map(([k,v])=>[k,decodeFirestoreValue(v)]));}
export function resolveServerValues(value,now){
 if(Array.isArray(value))return value.map(x=>resolveServerValues(x,now));
 if(value&&typeof value==='object'){
  if(value.__acsaServerTimestamp===true&&Object.keys(value).length===1)return timestamp(now);
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,resolveServerValues(v,now)]));
 }
 return value;
}
export const millis=value=>{if(value&&typeof value==='object'&&typeof value.__acsaTimestamp==='string')return Date.parse(value.__acsaTimestamp);return NaN;};

// 16-11-2026: una misma marca de tiempo puede escribirse de varias formas («…50.245Z», «…50.245000000Z», «…11Z»).
// El navegador la reconvierte al leerla y la reenvía con otra cantidad de decimales; compararla como texto
// rechazaba toda reimportación («Protected analysis authorship» / «Protected record field: createdAt»).
export function canonicalTimestamp(text){
 const m=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,9}))?Z$/.exec(String(text));
 if(!m)return String(text);
 const frac=(m[2]||'').padEnd(9,'0').replace(/0+$/,'');
 return m[1]+(frac?'.'+frac:'')+'Z';
}
export function canonicalData(value){
 if(Array.isArray(value))return value.map(canonicalData);
 if(value&&typeof value==='object'){
  if(typeof value.__acsaTimestamp==='string'&&Object.keys(value).length===1)return {__acsaTimestamp:canonicalTimestamp(value.__acsaTimestamp)};
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,canonicalData(v)]));
 }
 return value;
}
