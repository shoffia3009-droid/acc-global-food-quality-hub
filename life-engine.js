export const chileToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
export function calendarDay(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return null;
 const [y,m,d]=value.split('-').map(Number),t=Date.UTC(y,m-1,d),dt=new Date(t);
 return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?t/86400000:null;
}
export function lifeStatus(elab,venc,control=chileToday()){
 const a=calendarDay(elab),b=calendarDay(venc),c=calendarDay(control);
 const days=b!==null&&c!==null?b-c:null;
 const missing=!elab||!venc||!control,invalid=!missing&&(a===null||b===null||c===null||b<=a||a>c);
 const pct=missing||invalid?null:Math.max(0,Math.min(100,(b-c)/(b-a)*100));
 let status='green',label='Vida útil normal',color='green';
 if(invalid||missing){status=invalid?'invalid':'missing';label=invalid?'Revisar fechas':'Fechas incompletas';color='gray'}
 else if(days<0){status='expired';label='Vencido';color='red'}
 else if(days===0){status='today';label='Vence hoy';color='red'}
 else if(days<30){status='soon';label='Menos de 30 días';color='red'}
 else if(pct<30){status='orange';label='Atención · menos de 30%';color='orange'}
 else if(pct<60){status='yellow';label='Seguimiento · menos de 60%';color='yellow'}
 return {pct,days,status,label,color,alert:color!=='green',missing,invalid};
}
