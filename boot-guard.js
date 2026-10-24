// Guardia de arranque: si app.js (módulo con Firebase) no llega a cargar,
// los botones de acceso muestran un mensaje en vez de quedar sin respuesta.
(function(){
  var MSG='La aplicación no terminó de cargar (no se pudo descargar Firebase). Recarga con Ctrl+Shift+R. Si persiste, revisa la conexión o contacta al administrador.';
  function ready(){return window.__ACSA_APP_READY===true}
  function show(text){
    var el=document.getElementById('loginMsg')||document.getElementById('registerMsg');
    if(el){el.textContent=text;el.classList.add('error')}
  }
  function guard(e){if(ready())return;e.preventDefault();e.stopImmediatePropagation();show(MSG)}
  function attach(){
    var form=document.getElementById('loginForm');
    if(form)form.addEventListener('submit',guard,true);
    ['showRegisterBtn','googleLoginBtn','microsoftLoginBtn','resetPasswordBtn','registerBtn'].forEach(function(id){
      var b=document.getElementById(id);if(b)b.addEventListener('click',guard,true);
    });
    setTimeout(function(){if(!ready())show(MSG)},12000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach);else attach();
})();