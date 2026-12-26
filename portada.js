/* Portada Quality Hub: fecha y hora de Chile, clima de la planta y usuario conectado. */
(function(){
  /* ---- Ubicación de la planta para el clima. Cambia estos valores si es necesario. ---- */
  const PLANTA = window.QH_PLANTA || { nombre:'Requínoa', lat:-34.2867, lon:-70.8150 };   // Requínoa, Región de O'Higgins
  const ZONA = 'America/Santiago';
  const CLIMA_CADA_MIN = 30;

  const $=id=>document.getElementById(id);
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

  /* ---------- fecha y hora en la zona horaria de Chile ---------- */
  const fDay=new Intl.DateTimeFormat('es-CL',{timeZone:ZONA,weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const fShort=new Intl.DateTimeFormat('es-CL',{timeZone:ZONA,day:'numeric',month:'short'});
  const fTime=new Intl.DateTimeFormat('es-CL',{timeZone:ZONA,hour:'2-digit',minute:'2-digit',hour12:false});
  const fSec=new Intl.DateTimeFormat('es-CL',{timeZone:ZONA,second:'2-digit'});
  const fParts=new Intl.DateTimeFormat('en-CA',{timeZone:ZONA,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short'});
  function chileDate(now){ // fecha civil en Chile, como Date a mediodía UTC
    const p=Object.fromEntries(fParts.formatToParts(now).map(x=>[x.type,x.value]));
    return new Date(Date.UTC(+p.year,+p.month-1,+p.day,12));
  }
  function isoWeek(d){const t=new Date(d);const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/864e5+1)/7)}
  function tick(){
    const now=new Date(),today=chileDate(now);
    const mon=new Date(today);mon.setUTCDate(today.getUTCDate()-((today.getUTCDay()+6)%7));
    const sun=new Date(mon);sun.setUTCDate(mon.getUTCDate()+6);
    const fs=d=>fShort.format(new Date(d.getTime())).replace('.','');
    if($('qhpWeek'))$('qhpWeek').textContent='Semana '+isoWeek(today);
    if($('qhpWeekRange'))$('qhpWeekRange').textContent=fs(mon)+' al '+fs(sun)+' '+sun.getUTCFullYear();
    if($('qhpDate')){const wd=new Intl.DateTimeFormat('es-CL',{weekday:'long',timeZone:ZONA}).format(now),dm=new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:ZONA}).format(now);$('qhpDate').innerHTML='<small>'+wd+'</small><b>'+dm+'</b>'}
    if($('qhpTime'))$('qhpTime').textContent=fTime.format(now);
    if($('qhpSec'))$('qhpSec').textContent=fSec.format(now).padStart(2,'0');
  }

  /* ---------- clima (Open-Meteo, sin clave) ---------- */
  const ICON={
    sol:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
    luna:'<path d="M19.5 14.8A7.8 7.8 0 0 1 9.2 4.5a7.8 7.8 0 1 0 10.3 10.3Z"/>',
    parcial:'<circle cx="8.5" cy="8.5" r="3.4"/><path d="M8.5 2.3v1.4M2.3 8.5h1.4M4.1 4.1l1 1M12.9 4.1l-1 1"/><path d="M8.5 19.5h9a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6.9 3.2 3.2 0 0 0 .3 6.3Z"/>',
    nube:'<path d="M7 19h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1A3.5 3.5 0 0 0 7 19Z"/>',
    niebla:'<path d="M4 9h16M3 13h18M5 17h14"/>',
    lluvia:'<path d="M7 15h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1A3.5 3.5 0 0 0 7 15Z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
    nieve:'<path d="M7 15h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1A3.5 3.5 0 0 0 7 15Z"/><path d="M8.5 18.5h.01M12 20h.01M15.5 18.5h.01" stroke-width="2.6"/>',
    tormenta:'<path d="M7 14h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1A3.5 3.5 0 0 0 7 14Z"/><path d="m12.5 15-2.5 4h3l-2 3.5"/>'
  };
  function describe(code,isDay){
    if(code===0)return[isDay?'sol':'luna','Despejado'];
    if(code===1)return[isDay?'sol':'luna','Mayormente despejado'];
    if(code===2)return['parcial','Parcialmente nublado'];
    if(code===3)return['nube','Nublado'];
    if(code===45||code===48)return['niebla','Niebla'];
    if(code>=51&&code<=57)return['lluvia','Llovizna'];
    if(code>=61&&code<=67)return['lluvia','Lluvia'];
    if(code>=71&&code<=77)return['nieve','Nieve'];
    if(code>=80&&code<=82)return['lluvia','Chubascos'];
    if(code===85||code===86)return['nieve','Chubascos de nieve'];
    if(code>=95)return['tormenta','Tormenta eléctrica'];
    return['nube','Sin descripción'];
  }
  const CACHE_KEY='qh-clima-v1';
  function render(d,stale){
    const box=$('qhpWeather');if(!box)return;
    const c=d.current,day=d.daily||{};
    const [ic,txt]=describe(c.weather_code,c.is_day===1);
    const max=day.temperature_2m_max?.[0],min=day.temperature_2m_min?.[0],rain=day.precipitation_probability_max?.[0];
    const hora=fTime.format(new Date(d.fetchedAt));
    box.classList.remove('is-loading','is-error');
    box.innerHTML=`<svg class="q3-wx-icon" viewBox="0 0 24 24" aria-hidden="true">${ICON[ic]}</svg>
      <div class="q3-wx-main"><b>${Math.round(c.temperature_2m)}°</b><span>${txt}</span></div>
      <dl class="q3-wx-meta">
        ${Number.isFinite(max)?`<div><dt>Máx / mín</dt><dd>${Math.round(max)}° / ${Math.round(min)}°</dd></div>`:''}
        <div><dt>Sensación</dt><dd>${Math.round(c.apparent_temperature)}°</dd></div>
        <div><dt>Humedad</dt><dd>${Math.round(c.relative_humidity_2m)}%</dd></div>
        <div><dt>Viento</dt><dd>${Math.round(c.wind_speed_10m)} km/h</dd></div>
        ${Number.isFinite(rain)?`<div><dt>Prob. lluvia</dt><dd>${Math.round(rain)}%</dd></div>`:''}
      </dl>
      <small class="q3-wx-src">${PLANTA.nombre} · ${stale?'última lectura':'actualizado'} ${hora}</small>`;
  }
  async function loadWeather(){
    const box=$('qhpWeather');if(!box)return;
    let cached=null;try{cached=JSON.parse(localStorage.getItem(CACHE_KEY)||'null')}catch(e){}
    if(cached&&cached.current)render(cached,true);
    const url='https://api.open-meteo.com/v1/forecast?latitude='+PLANTA.lat+'&longitude='+PLANTA.lon+
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day'+
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone='+encodeURIComponent(ZONA);
    try{
      const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
      const d=await r.json();if(!d.current)throw new Error('sin datos');
      d.fetchedAt=Date.now();render(d,false);
      try{localStorage.setItem(CACHE_KEY,JSON.stringify(d))}catch(e){}
    }catch(err){
      if(!(cached&&cached.current)){box.classList.remove('is-loading');box.classList.add('is-error');box.innerHTML='<span>Clima no disponible sin conexión.</span>';}
    }
  }

  /* ---------- carrusel de fotos reales ---------- */
  function slideshow(){
    const hero=$('qp4');if(!hero)return;
    const slides=[...hero.querySelectorAll('.q4-slide')],dots=[...hero.querySelectorAll('.q4-dot')];
    const DUR=7000,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    hero.style.setProperty('--q4-dur',DUR+'ms');
    let i=0,timer=0,visible=true;
    function show(n){
      n=(n+slides.length)%slides.length;
      slides.forEach((s,k)=>s.classList.toggle('is-active',k===n));
      slides[n].querySelector('img')?.removeAttribute('loading');
      dots.forEach((d,k)=>{d.classList.toggle('is-active',k===n);d.classList.toggle('is-done',k<n);d.setAttribute('aria-selected',String(k===n));const bar=d.querySelector('i');bar.style.animation='none';void bar.offsetWidth;bar.style.animation=''});
      const d=slides[n].dataset,kick=$('q4Kick'),phr=$('q4Phrase'),cta=$('q4Cta');
      if(kick&&d.kick)kick.textContent='Nuestra planta · '+d.kick;
      if(phr&&d.phrase){phr.textContent=d.phrase;phr.classList.remove('q4-in');void phr.offsetWidth;phr.classList.add('q4-in');}
      if(cta&&d.go){cta.dataset.go=d.go;cta.firstChild.textContent=(d.cta||'Abrir')+' ';}
      i=n;restart();
      const next=slides[(n+1)%slides.length].querySelector('img');if(next)next.removeAttribute('loading');
    }
    function restart(){clearTimeout(timer);if(visible&&!document.hidden&&!reduce)timer=setTimeout(()=>show(i+1),DUR)}
    dots.forEach((d,k)=>d.addEventListener('click',()=>show(k)));
    // Deslizar con el dedo para cambiar de foto (celular).
    let x0=null;
    hero.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
    hero.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>45)show(i+(dx<0?1:-1))},{passive:true});
    document.addEventListener('visibilitychange',restart);
    if('IntersectionObserver' in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;restart()}).observe(hero);
    if(reduce)hero.classList.add('is-paused');
    show(0);
  }

  /* ---------- usuario y estados vacíos ---------- */
  function syncUser(){
    const src=$('userEmail');const raw=(src&&src.textContent||'').trim();if(!raw)return;
    const name=raw.includes('@')?raw.split('@')[0].replace(/[._-]+/g,' '):raw;
    const words=name.split(/\s+/).filter(Boolean);
    if($('qhpUserName'))$('qhpUserName').textContent=words.map(cap).join(' ')||'Calidad';
    if($('qhpInitials'))$('qhpInitials').textContent=(words.slice(0,2).map(w=>w[0]).join('')||'QH').toUpperCase();
  }
  const numeric=t=>/^\s*[\d.,\s]+\s*(kg|d)?\s*$/i.test(t);
  function markEmpty(){
    document.querySelectorAll('#kpis .kpi, #qhSummary .qh-summary-row').forEach(el=>{const b=el.querySelector('b');el.classList.toggle('is-empty',!b||!numeric(b.textContent))});
  }
  function start(){
    markEmpty();
    ['kpis','qhSummary'].forEach(id=>{const el=$(id);if(el&&'MutationObserver' in window)new MutationObserver(markEmpty).observe(el,{childList:true,subtree:true,characterData:true})});
    tick();setInterval(tick,1000);
    slideshow();
    loadWeather();setInterval(loadWeather,CLIMA_CADA_MIN*60000);
    window.addEventListener('online',loadWeather);
    syncUser();const src=$('userEmail');
    if(src&&'MutationObserver' in window)new MutationObserver(syncUser).observe(src,{childList:true,characterData:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
const SG_BASE=(document.currentScript&&document.currentScript.src)||location.href;
/* Signum · adornos de temporada: Navidad del 1 al 25 de diciembre; Año Nuevo (2026→2027 + fuegos) del 26 de diciembre al 2 de enero. */
(function(){
  const fp=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',month:'2-digit',day:'2-digit'});
  const ESTILO_NAVIDAD='arbol'; // arbol · nieve · guirnalda
  const ARBOL_LUGAR='lado'; // lado (columna derecha, bajo los avisos) · borde (esquina de la foto) · reloj
  // Árbol de luces: espiral de luces cálidas, estrella con brillo.
  function arbol(){
    let luces='';const N=54;
    for(let i=0;i<N;i++){const t=i/(N-1),y=34+t*150,half=6+t*62,x=90+Math.sin(t*Math.PI*7)*half,c=i%3===0?'#ff4d5e':i%3===1?'#ffd27a':'#fff4d6',r=i%3===2?2.4:3.4;
      const dur=(1.1+((i*37)%13)/10).toFixed(2),del=((i*0.41)%2.3).toFixed(2);
      luces+=`<g class="lz" style="animation-duration:${dur}s;animation-delay:-${del}s"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r*2.6).toFixed(1)}" fill="${c}" opacity=".28"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}"/></g>`}
    return `<svg viewBox="0 0 180 210" aria-hidden="true"><defs><filter id="sgGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="sgStar"><stop offset="0" stop-color="#fff8df"/><stop offset=".6" stop-color="#ffd27a"/><stop offset="1" stop-color="#d9a441"/></radialGradient></defs><path d="M90 186V200" stroke="#d9a441" stroke-width="3" stroke-linecap="round"/><g filter="url(#sgGl)">${luces}</g><g filter="url(#sgGl)"><path class="tw" d="M90 6l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L90 34.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8z" fill="url(#sgStar)"/></g><text x="90" y="208" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="0">.</text></svg><p class="sg-fn">Feliz Navidad</p>`;
  }
  // 22-12-2026: video de Cristina ("Navidad de verano"): árbol real frente a viñas y cordillera. En loop, sin sonido; con imagen fija si el equipo pide menos movimiento.
  function VIDEO(){const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;const v=new URL('assets/navidad/arbol-verano',SG_BASE).pathname;
    return quieto?`<img class="sg-arbol-video" src="${v}.jpg?v=20261225-s34" alt="" decoding="async"><p class="sg-fn">Feliz Navidad</p>`
      :`<video class="sg-arbol-video" poster="${v}.jpg?v=20261225-s34" autoplay muted loop playsinline preload="auto" disablepictureinpicture aria-hidden="true"><source src="${v}.webm?v=20261225-s34" type="video/webm"><source src="${v}.mp4?v=20261225-s34" type="video/mp4"></video><p class="sg-fn">Feliz Navidad</p>`}
  function nieve(){let o='';for(let i=0;i<42;i++){o+=`<i style="left:${(Math.random()*100).toFixed(1)}%;animation-duration:${(7+Math.random()*9).toFixed(1)}s;animation-delay:-${(Math.random()*14).toFixed(1)}s;width:${(2+Math.random()*4).toFixed(1)}px;height:${(2+Math.random()*4).toFixed(1)}px;opacity:${(.45+Math.random()*.5).toFixed(2)}"></i>`}return `<div class="sg-nieve">${o}</div><p class="sg-fn sg-fn-nieve">Feliz Navidad</p>`}
  function guirnalda(){
    let path='M0 6',bul='';const W=1000,n=9;
    for(let k=0;k<n;k++){const x0=k*W/n,x1=(k+1)*W/n;path+=` Q ${((x0+x1)/2).toFixed(0)} 40 ${x1.toFixed(0)} 6`}
    for(let k=0;k<n*3;k++){const seg=Math.floor(k/3),u=(k%3+1)/4,x0=seg*W/n,x1=(seg+1)*W/n,xm=(x0+x1)/2;const x=(1-u)*(1-u)*x0+2*(1-u)*u*xm+u*u*x1,y=(1-u)*(1-u)*6+2*(1-u)*u*40+u*u*6;const c=k%2?'#ffd27a':'#ff4d5e';
      bul+=`<g class="tw" style="animation-delay:${(k*0.23%2.6).toFixed(2)}s"><rect x="${(x-2.5).toFixed(1)}" y="${(y-2).toFixed(1)}" width="5" height="5" rx="1" fill="#2a2a2e"/><ellipse cx="${x.toFixed(1)}" cy="${(y+9).toFixed(1)}" rx="5.2" ry="7.6" fill="${c}"/></g>`}
    return `<svg class="sg-guir" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="sgGl2" x="-20%" y="-50%" width="140%" height="220%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="${path}" fill="none" stroke="#1b1b1f" stroke-width="2"/><g filter="url(#sgGl2)">${bul}</g></svg><p class="sg-fn sg-fn-guir">Feliz Navidad</p>`;
  }
  const ray=(cx,cy,r,col,n)=>{let o='';for(let i=0;i<n;i++){const a=i*2*Math.PI/n,x1=cx+Math.cos(a)*r*.35,y1=cy+Math.sin(a)*r*.35,x2=cx+Math.cos(a)*r,y2=cy+Math.sin(a)*r;o+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="1.6" fill="${col}" stroke="none"/>`}return o};
  const FUEGOS=`<svg viewBox="0 0 150 130" aria-hidden="true"><g class="fw a" fill="none" stroke="#e23444" stroke-width="1.8" stroke-linecap="round">${ray(55,50,40,'#e23444',14)}</g><g class="fw b" fill="none" stroke="#f3d27a" stroke-width="1.6" stroke-linecap="round">${ray(110,38,28,'#f3d27a',12)}</g><g class="fw c" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round">${ray(100,95,24,'#ffffff',10)}</g></svg>`;
  // 26-12-2026 (pedido de Cristina): Año Nuevo con el 6 cayendo y el 7 subiendo (2026 → 2027), con fuegos de fondo.
  function anonuevo(){
    return `<div class="sg-an">${FUEGOS}<div class="sg-anio" aria-hidden="true"><span>2</span><span>0</span><span>2</span><span class="sg-flip"><b class="sg-d6">6</b><b class="sg-d7">7</b></span></div></div><p class="sg-fn sg-fn-an">Feliz Año Nuevo</p>`;
  }
  // 26-12-2026: video de Cristina para Año Nuevo (fuegos sobre la cordillera · "2027 ¡Feliz Año!"). Va en el espacio grande, sin texto encima (el video ya lo trae).
  function ANVIDEO(){const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;const v=new URL('assets/anonuevo/fuegos-2027',SG_BASE).pathname;
    return quieto?`<img class="sg-arbol-video" src="${v}.jpg?v=20261226-s36" alt="" decoding="async">`
      :`<video class="sg-arbol-video" poster="${v}.jpg?v=20261226-s36" autoplay muted loop playsinline preload="auto" disablepictureinpicture aria-hidden="true"><source src="${v}.mp4?v=20261226-s36" type="video/mp4"></video>`}
  function poner(){
    const hero=document.querySelector('#home .q4-hero');if(!hero)return;
    const p=Object.fromEntries(fp.formatToParts(new Date()).map(x=>[x.type,x.value]));const m=+p.month,d=+p.day;
    const qs=new URLSearchParams(location.search),forz=qs.get('temporada'),est=qs.get('navidad')||ESTILO_NAVIDAD;
    const tipo=forz==='navidad'||forz==='anonuevo'?forz:(m===12&&d<=25)?'navidad':((m===12&&d>=26)||(m===1&&d<=2))?'anonuevo':'';
    const clave=tipo==='navidad'?'navidad-'+est:tipo;
    const lugar=qs.get('arbol')||ARBOL_LUGAR;
    const hoy=document.querySelector('#home .q3-today'),lado=document.querySelector('#home .ds-side');
    // Año Nuevo también va al espacio grande del costado (como el árbol), reusando su estilo.
    const anLado=tipo==='anonuevo'&&!!lado;
    const host=clave==='navidad-arbol'&&lugar==='reloj'&&hoy?hoy:((clave==='navidad-arbol'&&lugar==='lado'&&lado)||anLado)?lado:hero;
    if(lado)lado.classList.toggle('sg-con-arbol',host===lado);
    document.querySelectorAll('#home .sg-temporada').forEach(x=>{if(x.parentNode!==host)x.remove()});
    let el=host.querySelector('.sg-temporada');
    hero.classList.remove('sg-con-guirnalda');
    if(!tipo){if(el)el.remove();return}
    if(!el){el=document.createElement('div');host.appendChild(el)}
    const enLado=host===lado;
    el.className='sg-temporada sg-t-'+clave+(enLado?' sg-arbol-lado sg-t-navidad-arbol':clave==='navidad-arbol'?' sg-arbol-'+(host===hoy?'reloj':'borde'):'');el.setAttribute('aria-hidden','true');
    const marca=clave+(enLado?':video':'');
    if(enLado)el.style.setProperty('--sg-poster',`url('${new URL((tipo==='anonuevo'?'assets/anonuevo/fuegos-2027.jpg?v=20261226-s36':'assets/navidad/arbol-verano.jpg?v=20261225-s34'),SG_BASE).pathname}')`);else el.style.removeProperty('--sg-poster');
    if(el.dataset.tipo!==marca){el.dataset.tipo=marca;el.innerHTML=tipo==='anonuevo'?(enLado?ANVIDEO():anonuevo()):est==='nieve'?nieve():est==='guirnalda'?guirnalda():enLado?VIDEO():arbol()}
    if(clave==='navidad-guirnalda')hero.classList.add('sg-con-guirnalda');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poner);else poner();
  setInterval(poner,10*60*1000);
})();
