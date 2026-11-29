/* Turns the inline "Add Doctor / Add Lab / Add Invoice" collapsible forms into a popup (modal).
   The form fields and the page's own save function are reused unchanged: the form is moved into
   the popup and the popup closes after a successful save. Stores nothing. */
(function(){
  var CFG=[
    {sel:'details.doctor-details',  save:'saveDoctor', field:'doctorName',  form:'.doctor-form'},
    {sel:'details.lab-details',     save:'saveLab',    field:'labName',     form:'.lab-form', noClear:true},
    {sel:'details.invoice-form-details', save:'saveBill', field:'beneficiary', form:'.invoice-form-card'}
  ];
  function css(){
    if(document.getElementById('addModalCss')) return;
    var s=document.createElement('style'); s.id='addModalCss';
    s.textContent=
    '.add-modal-trigger{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:54px;padding:12px 18px;border:0;border-radius:16px;cursor:pointer;font:inherit;font-size:16px;font-weight:700;color:#fff;background:linear-gradient(135deg,#2563eb,#06b6d4);box-shadow:0 8px 22px rgba(6,182,212,.25)}'+
    '.add-modal-trigger:active{transform:scale(.99)}'+
    '.add-modal-overlay{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.66);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}'+
    '.add-modal-overlay.open{display:flex}'+
    '.add-modal-dialog{position:relative;width:min(560px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;border-radius:22px;overflow:hidden;background:#0f172a;color:#e2e8f0;border:1px solid rgba(148,163,184,.25);box-shadow:0 30px 80px rgba(0,0,0,.55)}'+
    'body.light-mode .add-modal-dialog,html[data-theme="light"] .add-modal-dialog{background:#fff;color:#0f172a;border-color:rgba(15,23,42,.15)}'+
    '.add-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid rgba(148,163,184,.2);font-size:18px;font-weight:800}'+
    '.add-modal-head span{display:flex;align-items:center;gap:10px}'+
    '.add-modal-close{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:1px solid rgba(148,163,184,.3);background:rgba(148,163,184,.12);color:inherit;font-size:18px;cursor:pointer}'+
    '.add-modal-body{padding:16px 18px calc(18px + env(safe-area-inset-bottom,0px));overflow-y:auto;-webkit-overflow-scrolling:touch}'+
    '.add-modal-body .doctor-form,.add-modal-body .lab-form{display:flex;flex-direction:column;gap:12px;padding:0;margin:0;max-height:none;background:none;border:0;box-shadow:none}'+
    '.add-modal-body .invoice-form-card{margin:0;box-shadow:none;border:0;background:none;padding:0}'+
    '.add-modal-body input,.add-modal-body select,.add-modal-body textarea{width:100%;box-sizing:border-box;min-height:46px;font-size:16px}'+
    '.add-modal-body button{min-height:48px}'+
    '@media (max-width:600px){.add-modal-overlay{align-items:flex-end;padding:0}.add-modal-dialog{width:100%;max-height:92dvh;border-radius:22px 22px 0 0}}';
    document.head.appendChild(s);
  }
  function setup(c){
    var d=document.querySelector(c.sel); if(!d||d.getAttribute('data-modalized')) return false;
    var sum=d.querySelector('summary'); var form=d.querySelector(c.form); if(!form) return false;
    var label=sum?sum.querySelector('[data-i18n]'):null; var icon=sum?sum.querySelector('i'):null;
    var trig=document.createElement('button'); trig.type='button'; trig.className='add-modal-trigger';
    trig.innerHTML='<i class="fa-solid fa-plus"></i>'; 
    if(label){ trig.appendChild(label.cloneNode(true)); } else { var sp=document.createElement('span'); sp.textContent='Add'; trig.appendChild(sp); }
    var ov=document.createElement('div'); ov.className='add-modal-overlay'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true');
    var dlg=document.createElement('div'); dlg.className='add-modal-dialog';
    var head=document.createElement('div'); head.className='add-modal-head';
    var ht=document.createElement('span'); if(icon) ht.appendChild(icon.cloneNode(true)); if(label) ht.appendChild(label.cloneNode(true));
    var x=document.createElement('button'); x.type='button'; x.className='add-modal-close'; x.setAttribute('aria-label','Close'); x.innerHTML='<i class="fa-solid fa-xmark"></i>';
    head.appendChild(ht); head.appendChild(x);
    var body=document.createElement('div'); body.className='add-modal-body';
    body.appendChild(form);                       /* move the real form (ids and handlers kept) */
    dlg.appendChild(head); dlg.appendChild(body); ov.appendChild(dlg);
    d.setAttribute('data-modalized','1'); d.style.display='none';
    d.parentNode.insertBefore(trig,d);
    document.body.appendChild(ov);
    function open(){ ov.classList.add('open'); document.body.style.overflow='hidden'; setTimeout(function(){ var f=document.getElementById(c.field); if(f) f.focus(); },60); }
    function close(){ ov.classList.remove('open'); document.body.style.overflow=''; }
    trig.addEventListener('click',open); x.addEventListener('click',close);
    ov.addEventListener('mousedown',function(e){ if(e.target===ov) close(); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&ov.classList.contains('open')) close(); });
    var orig=window[c.save];
    if(typeof orig==='function'){
      window[c.save]=async function(){
        var f0=document.getElementById(c.field); var had=!!(f0&&f0.value.trim());
        var alerted=false, oa=window.alert; window.alert=function(){ alerted=true; return oa.apply(window,arguments); };
        var r; try{ r=await orig.apply(this,arguments); } finally {
          window.alert=oa;
          var f=document.getElementById(c.field);
          var ok=c.noClear ? (had&&!alerted) : (had&&f&&!f.value);   /* page clears its form only on success; the labs page does not, so it counts as saved when it did not alert */
          if(ok){ if(c.noClear) form.querySelectorAll('input').forEach(function(i){ i.value=''; }); close(); }
        }
        return r;
      };
    }
    return true;
  }
  function run(){ css(); CFG.forEach(setup); }
  if(document.readyState==='complete') run(); else window.addEventListener('load',run);
})();
