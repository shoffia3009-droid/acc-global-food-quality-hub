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
 let status='ok',label='Sin alerta';
 if(invalid){status='invalid';label='Revisar fechas'}
 else if(days!==null&&days<0){status='expired';label='Vencido'}
 else if(days===0){status='today';label='Vence hoy'}
 else if(days!==null&&days<30){status='soon';label='Menos de 30 días'}
 else if(missing){status='missing';label='Fechas incompletas'}
 else {const [y,m,d]=control.split('-').map(Number);const end=new Date(Date.UTC(y,m+3,0)).getUTCDate();const threshold=Date.UTC(y,m+2,Math.min(d,end))/86400000;if(b<=threshold){status='lab';label='Revisión de laboratorio'}}
 return {pct,days,status,label,alert:status!=='ok',missing,invalid};
}
