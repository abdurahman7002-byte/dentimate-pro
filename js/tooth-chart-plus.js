/* Tooth chart improvements (loaded after patient-file.js). Same data (patient_teeth rows:
   patient_id, tooth_number, tooth_status). Adds: FDI names and quadrant labels, a phone layout
   with big touch targets, a searchable status picker (bottom sheet on phones), multi-select,
   Clear and Undo, a legend of the statuses in use, and a primary/permanent toggle. */
(function(){
  if(typeof supabaseClient==='undefined'||window.__tcpInit) return; window.__tcpInit=true;
  function ar(){ return (document.documentElement.getAttribute('lang')||'ar').toLowerCase().indexOf('ar')===0; }
  function T(a,e){ return ar()?a:e; }
  var Q={1:['Upper right','\u0639\u0644\u0648\u064a \u0623\u064a\u0645\u0646'],2:['Upper left','\u0639\u0644\u0648\u064a \u0623\u064a\u0633\u0631'],3:['Lower left','\u0633\u0641\u0644\u064a \u0623\u064a\u0633\u0631'],4:['Lower right','\u0633\u0641\u0644\u064a \u0623\u064a\u0645\u0646']};
  var PN=['','Central incisor','Lateral incisor','Canine','First premolar','Second premolar','First molar','Second molar','Third molar'];
  var PA=['','\u0642\u0627\u0637\u0639\u0629 \u0645\u0631\u0643\u0632\u064a\u0629','\u0642\u0627\u0637\u0639\u0629 \u062c\u0627\u0646\u0628\u064a\u0629','\u0646\u0627\u0628','\u0636\u0627\u062d\u0643 \u0623\u0648\u0644','\u0636\u0627\u062d\u0643 \u062b\u0627\u0646\u064a','\u0636\u0631\u0633 \u0623\u0648\u0644','\u0636\u0631\u0633 \u062b\u0627\u0646\u064a','\u0636\u0631\u0633 \u0627\u0644\u0639\u0642\u0644'];
  var PRIM={A:['Central incisor','\u0642\u0627\u0637\u0639\u0629 \u0645\u0631\u0643\u0632\u064a\u0629'],B:['Lateral incisor','\u0642\u0627\u0637\u0639\u0629 \u062c\u0627\u0646\u0628\u064a\u0629'],C:['Canine','\u0646\u0627\u0628'],D:['First molar','\u0636\u0631\u0633 \u0623\u0648\u0644'],E:['Second molar','\u0636\u0631\u0633 \u062b\u0627\u0646\u064a']};
  var PQ={UR:Q[1],UL:Q[2],LL:Q[3],LR:Q[4]};
  function info(id){
    if(/^[1-4][1-8]$/.test(id)){ var q=+id[0], n=+id[1]; return {q:Q[q][ar()?1:0], name:(ar()?PA:PN)[n], short:id}; }
    var m=/^(UR|UL|LR|LL)_([A-E])$/.exec(id);
    if(m) return {q:PQ[m[1]][ar()?1:0], name:PRIM[m[2]][ar()?1:0]+' ('+T('primary','\u0644\u0628\u0646\u064a')+')', short:m[2]};
    return {q:'',name:'',short:id};
  }
  function label(s){ try{ return getToothLabel(s); }catch(_){ return s; } }

  /* ---------- styles ---------- */
  var st=document.createElement('style');
  st.textContent=
  '#toothChart,#primaryToothChart,.tooth-chart-wrapper{direction:ltr}'+
  '.tcp-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'+
  '.tcp-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid rgba(148,163,184,.35);background:rgba(148,163,184,.12);color:inherit;font:inherit;font-weight:700;font-size:14px;cursor:pointer}'+
  '.tcp-btn[disabled]{opacity:.4;cursor:default}'+
  '.tcp-btn.on{background:#2563eb;border-color:#60a5fa;color:#fff}'+
  '.tooth.tcp-picked{outline:3px solid #38bdf8;outline-offset:-1px;box-shadow:0 0 0 4px rgba(56,189,248,.25)}'+
  '.tcp-q{display:none}'+
  '.tcp-legend{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}'+
  '.tcp-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;background:rgba(148,163,184,.14);border:1px solid rgba(148,163,184,.3)}'+
  '.tcp-dot{width:12px;height:12px;border-radius:50%;flex:0 0 12px;border:2px solid var(--c,#10b981);background:var(--c,#10b981);opacity:.9}'+
  '.tcp-pick{position:sticky;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:50;display:none;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding:10px 14px;border-radius:14px;background:#1d4ed8;color:#fff;font-weight:700}'+
  '.tcp-pick.show{display:flex}.tcp-pick button{min-height:44px;padding:8px 14px;border-radius:10px;border:0;font:inherit;font-weight:800;cursor:pointer}'+
  '.tcp-ov{position:fixed;inset:0;z-index:10060;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.66)}'+
  '.tcp-ov.open{display:flex}'+
  '.tcp-sheet{width:min(620px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;border-radius:22px;overflow:hidden;background:#0f172a;color:#e2e8f0;border:1px solid rgba(148,163,184,.25);box-shadow:0 30px 80px rgba(0,0,0,.55)}'+
  'html[data-theme="light"] .tcp-sheet,body.light-mode .tcp-sheet{background:#fff;color:#0f172a}'+
  '.tcp-head{padding:14px 16px;border-bottom:1px solid rgba(148,163,184,.2);display:flex;gap:10px;align-items:center;justify-content:space-between}'+
  '.tcp-head b{font-size:18px;display:block}.tcp-head small{opacity:.75;font-size:13px}'+
  '.tcp-x{flex:0 0 44px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(148,163,184,.3);background:rgba(148,163,184,.12);color:inherit;font-size:18px;cursor:pointer}'+
  '.tcp-body{padding:12px 16px calc(16px + env(safe-area-inset-bottom,0px));overflow-y:auto;-webkit-overflow-scrolling:touch}'+
  '.tcp-search{width:100%;box-sizing:border-box;min-height:46px;padding:8px 14px;border-radius:12px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.12);color:inherit;font-size:16px;margin-bottom:10px}'+
  '.tcp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}'+
  '.tcp-opt{display:flex;align-items:center;gap:8px;min-height:48px;padding:6px 10px;border-radius:12px;border:2px solid transparent;background:rgba(148,163,184,.13);color:inherit;font:inherit;font-size:13px;font-weight:700;text-align:start;cursor:pointer}'+
  '.tcp-opt.cur{border-color:var(--c,#10b981);background:rgba(16,185,129,.18)}'+
  '.tcp-acts{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}'+
  '@media (max-width:700px){'+
    '.tcp-ov{align-items:flex-end;padding:0}.tcp-sheet{width:100%;max-height:90dvh;border-radius:22px 22px 0 0}.tcp-grid{grid-template-columns:repeat(2,1fr)}'+
    '.tooth-chart-wrapper{overflow-x:hidden}'+
    '#toothChart,#primaryToothChart{width:100%;min-width:0;padding:8px 0}'+
    '#upperTeeth.teeth-row,#lowerTeeth.teeth-row,#primaryUpperTeeth,#primaryLowerTeeth{flex-wrap:wrap!important;width:100%!important;padding:6px 2px!important;gap:2px!important;justify-content:flex-start!important}'+
    '#upperTeeth .tooth,#lowerTeeth .tooth{flex:0 0 calc(12.5% - 2px)!important;min-width:0!important;width:calc(12.5% - 2px)!important;height:104px!important;padding:6px 1px!important;gap:4px!important;border-radius:10px!important}'+
    '#primaryUpperTeeth .tooth,#primaryLowerTeeth .tooth{flex:0 0 calc(20% - 3px)!important;min-width:0!important;width:calc(20% - 3px)!important;height:104px!important;padding:6px 1px!important}'+
    '.tooth .tooth-image{width:26px!important;height:40px!important}'+
    '.tooth .tooth-number{font-size:13px!important;padding:3px 6px!important}'+
    '.tooth .tooth-status{display:none!important}'+
    '.tooth:hover{transform:none!important}'+
    '.tcp-q{display:block;flex:0 0 100%;font-size:12px;font-weight:800;opacity:.8;padding:6px 4px 2px}'+
    '#toothChart .chart-cross,#primaryToothChart .chart-cross{display:none!important}'+
  '}';
  document.head.appendChild(st);

  /* ---------- helpers ---------- */
  var colorCache={};
  function colorOf(s){
    if(colorCache[s]) return colorCache[s];
    var p=document.createElement('div'); p.className='tooth '+s; p.style.cssText='position:absolute;left:-9999px;top:0;width:10px;height:10px';
    document.body.appendChild(p); var c=getComputedStyle(p).borderTopColor; p.remove();
    if(!c||c==='rgba(0, 0, 0, 0)') c='#10b981'; return (colorCache[s]=c);
  }
  var states=(typeof toothStates!=='undefined'&&toothStates.length)?toothStates.slice():[];
  if(states.indexOf('healthy')<0) states.unshift('healthy');
  var picked=[], multi=false, undoStack=[];

  function reload(){ try{ loadToothChart(); }catch(_){} try{ loadPrimaryToothChart(); }catch(_){} }
  async function readStates(ids){
    var r=await supabaseClient.from('patient_teeth').select('tooth_number,tooth_status').eq('patient_id',patientId).in('tooth_number',ids);
    var m={}; (r.data||[]).forEach(function(x){ m[x.tooth_number]=x.tooth_status; }); return m;
  }
  async function apply(ids,state,noUndo){
    var before=await readStates(ids);
    for(var i=0;i<ids.length;i++){
      var id=ids[i];
      var d=await supabaseClient.from('patient_teeth').delete().eq('patient_id',patientId).eq('tooth_number',id);
      if(d.error) break;
      if(state && state!=='clear'){
        var ins=await supabaseClient.from('patient_teeth').insert([{patient_id:patientId,tooth_number:id,tooth_status:state}]);
        if(ins.error) break;
      }
    }
    if(!noUndo) undoStack.push(ids.map(function(id){ return {id:id,prev:before[id]||null}; }));
    refreshBar(); setTimeout(reload,120);
  }
  async function undo(){
    var last=undoStack.pop(); if(!last) return;
    for(var i=0;i<last.length;i++){
      var it=last[i];
      await supabaseClient.from('patient_teeth').delete().eq('patient_id',patientId).eq('tooth_number',it.id);
      if(it.prev) await supabaseClient.from('patient_teeth').insert([{patient_id:patientId,tooth_number:it.id,tooth_status:it.prev}]);
    }
    refreshBar(); setTimeout(reload,120);
  }

  /* ---------- status sheet ---------- */
  var ov=document.createElement('div'); ov.className='tcp-ov'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true');
  ov.innerHTML='<div class="tcp-sheet"><div class="tcp-head"><div><b id="tcpTitle"></b><small id="tcpSub"></small></div><button type="button" class="tcp-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><div class="tcp-body"><input class="tcp-search" id="tcpSearch" type="search"><div class="tcp-grid" id="tcpGrid"></div><div class="tcp-acts"><button type="button" class="tcp-btn" id="tcpClear"></button></div></div></div>';
  document.body.appendChild(ov);
  var targets=[], curState=null;
  function closeSheet(){ ov.classList.remove('open'); document.body.style.overflow=''; }
  function fill(){
    var q=(document.getElementById('tcpSearch').value||'').toLowerCase(), g=document.getElementById('tcpGrid'); g.innerHTML='';
    states.forEach(function(s){
      var l=label(s); if(q && l.toLowerCase().indexOf(q)<0 && s.indexOf(q)<0) return;
      var b=document.createElement('button'); b.type='button'; b.className='tcp-opt'+(s===curState?' cur':''); b.style.setProperty('--c',colorOf(s));
      b.innerHTML='<span class="tcp-dot"></span><span></span>'; b.lastChild.textContent=l;
      b.addEventListener('click',function(){ var t=targets.slice(); closeSheet(); apply(t,s); clearPick(); });
      g.appendChild(b);
    });
  }
  ov.querySelector('.tcp-x').addEventListener('click',closeSheet);
  ov.addEventListener('mousedown',function(e){ if(e.target===ov) closeSheet(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeSheet(); });
  document.getElementById('tcpSearch').addEventListener('input',fill);
  document.getElementById('tcpClear').addEventListener('click',function(){ var t=targets.slice(); closeSheet(); apply(t,'clear'); clearPick(); });
  async function openSheet(ids){
    targets=ids; var i0=info(ids[0]);
    document.getElementById('tcpTitle').textContent=ids.length>1?(ids.length+' '+T('\u0623\u0633\u0646\u0627\u0646','teeth')):(T('\u0627\u0644\u0633\u0646 ','Tooth ')+i0.short);
    document.getElementById('tcpSub').textContent=ids.length>1?ids.join(', '):(i0.q+(i0.name?' \u00b7 '+i0.name:''));
    var s=document.getElementById('tcpSearch'); s.value=''; s.placeholder=T('\u0627\u0628\u062d\u062b \u0639\u0646 \u062d\u0627\u0644\u0629...','Search a status...');
    document.getElementById('tcpClear').innerHTML='<i class="fa-solid fa-eraser"></i> '+T('\u0645\u0633\u062d \u0627\u0644\u062d\u0627\u0644\u0629 (\u0633\u0644\u064a\u0645)','Clear status (healthy)');
    curState=null;
    if(ids.length===1){ var m=await readStates(ids); curState=m[ids[0]]||'healthy'; }
    fill(); ov.classList.add('open'); document.body.style.overflow='hidden';
  }

  /* take over the old picker */
  window.openToothModal=function(tooth){ if(multi){ togglePick(tooth); } else openSheet([tooth]); };
  window.closeToothModal=closeSheet;

  /* ---------- multi select ---------- */
  function togglePick(id){ var i=picked.indexOf(id); if(i<0) picked.push(id); else picked.splice(i,1); paintPicks(); }
  function clearPick(){ picked=[]; paintPicks(); }
  function paintPicks(){
    try{ renderJawsAll(); }catch(_){}
    document.querySelectorAll('.tooth[data-tooth]').forEach(function(el){ el.classList.toggle('tcp-picked',picked.indexOf(el.getAttribute('data-tooth'))>=0); });
    var bar=document.getElementById('tcpPick'); if(!bar) return;
    bar.classList.toggle('show',multi);
    bar.querySelector('span').textContent=picked.length+' '+T('\u0645\u062d\u062f\u062f','selected');
    bar.querySelector('.go').disabled=!picked.length;
  }
  function refreshBar(){
    var u=document.getElementById('tcpUndo'); if(u) u.disabled=!undoStack.length;
    var m=document.getElementById('tcpMulti'); if(m) m.classList.toggle('on',multi);
  }

  /* ---------- toolbar + legend ---------- */
  function build(){
    var chart=document.getElementById('toothChart'); if(!chart||document.getElementById('tcpBar')) return;
    var card=chart.closest('.card'); var wrap=chart.closest('.tooth-chart-wrapper'); if(!card||!wrap) return;
    var bar=document.createElement('div'); bar.className='tcp-bar'; bar.id='tcpBar';
    bar.innerHTML=
      '<div class="ta-seg" id="tcpView"><button type="button" data-v="jaws"></button><button type="button" data-v="grid"></button></div>'+
      '<button type="button" class="tcp-btn" id="tcpMulti"><i class="fa-solid fa-hand-pointer"></i><span></span></button>'+
      '<button type="button" class="tcp-btn" id="tcpUndo" disabled><i class="fa-solid fa-rotate-left"></i><span></span></button>'+
      '<button type="button" class="tcp-btn" id="tcpPrim"><i class="fa-solid fa-child"></i><span></span></button>';
    wrap.parentNode.insertBefore(bar,wrap);
    var pick=document.createElement('div'); pick.className='tcp-pick'; pick.id='tcpPick';
    pick.innerHTML='<span></span><div style="display:flex;gap:8px"><button type="button" class="go" style="background:#fff;color:#1d4ed8"></button><button type="button" class="no" style="background:rgba(255,255,255,.2);color:#fff"></button></div>';
    wrap.parentNode.insertBefore(pick,wrap.nextSibling);
    var leg=document.createElement('div'); leg.className='tcp-legend'; leg.id='tcpLegend'; pick.parentNode.insertBefore(leg,pick.nextSibling);
    document.getElementById('tcpMulti').addEventListener('click',function(){ multi=!multi; if(!multi) picked=[]; paintPicks(); refreshBar(); });
    document.getElementById('tcpUndo').addEventListener('click',undo);
    document.getElementById('tcpView').addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; view=b.getAttribute('data-v'); renderJawsAll(); });
    document.getElementById('tcpPrim').addEventListener('click',function(){ var c=document.getElementById('primaryChartCard'); if(c){ var show=c.style.display==='none'; c.style.display=show?'block':'none'; if(show) c.scrollIntoView({behavior:'smooth',block:'nearest'}); text(); } });
    pick.querySelector('.go').addEventListener('click',function(){ if(picked.length) openSheet(picked.slice()); });
    pick.querySelector('.no').addEventListener('click',function(){ multi=false; picked=[]; paintPicks(); refreshBar(); });
    text();
  }
  function text(){
    var set=function(id,t){ var e=document.querySelector('#'+id+' span'); if(e) e.textContent=t; };
    set('tcpMulti',T('\u062a\u062d\u062f\u064a\u062f \u0639\u062f\u0629 \u0623\u0633\u0646\u0627\u0646','Select several'));
    set('tcpUndo',T('\u062a\u0631\u0627\u062c\u0639','Undo'));
    var vb=document.querySelectorAll('#tcpView button'); if(vb.length){ vb[0].textContent=T('\u0627\u0644\u0641\u0643\u0627\u0646','Jaws'); vb[1].textContent=T('\u0634\u0628\u0643\u0629','Grid'); }
    var c=document.getElementById('primaryChartCard'); var shown=c&&c.style.display!=='none';
    set('tcpPrim',shown?T('\u0625\u062e\u0641\u0627\u0621 \u0627\u0644\u0623\u0633\u0646\u0627\u0646 \u0627\u0644\u0644\u0628\u0646\u064a\u0629','Hide primary teeth'):T('\u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0623\u0633\u0646\u0627\u0646 \u0627\u0644\u0644\u0628\u0646\u064a\u0629','Show primary teeth'));
    var p=document.getElementById('tcpPick'); if(p){ p.querySelector('.go').textContent=T('\u0627\u062e\u062a\u0631 \u0627\u0644\u062d\u0627\u0644\u0629','Choose status'); p.querySelector('.no').textContent=T('\u0625\u0644\u063a\u0627\u0621','Cancel'); }
  }


  /* ---------- anatomical jaws view (default) ---------- */
  var view='jaws';
  var PH=window.innerWidth<600;
  var JS={perm:{jaw:PH?'upper':'both',zoom:PH?1.5:1},prim:{jaw:PH?'upper':'both',zoom:PH?1.5:1}};
  var IDS={
    perm:{u:['18','17','16','15','14','13','12','11','21','22','23','24','25','26','27','28'],l:['48','47','46','45','44','43','42','41','31','32','33','34','35','36','37','38']},
    prim:{u:['UR_E','UR_D','UR_C','UR_B','UR_A','UL_A','UL_B','UL_C','UL_D','UL_E'],l:['LR_E','LR_D','LR_C','LR_B','LR_A','LL_A','LL_B','LL_C','LL_D','LL_E']}
  };
  function savedFromDom(){
    var m={}; document.querySelectorAll('.tooth[data-tooth]').forEach(function(el){ var c=(el.className.match(/tooth\s+(\S+)/)||[])[1]||'healthy'; m[el.getAttribute('data-tooth')]=c; }); return m;
  }
  function jawsSvg(kind,saved){
    var A=window.ToothArt; if(!A) return '';
    var primary=kind==='prim', g=A.archGeometry(primary), st=JS[kind];
    var up=A.layoutArch(IDS[kind].u,'upper',primary), lo=A.layoutArch(IDS[kind].l,'lower',primary);
    var vb=A.ART_VIEWBOX[st.jaw];
    function ring(cy,upper,grow){ var rx=g.rx+grow, ry=g.ry+grow, d=0.14, sn=Math.sin(d), cs=Math.cos(d); var x0=g.cx-rx*cs, x1=g.cx+rx*cs, y0=upper?cy+ry*sn:cy-ry*sn; return 'M'+x0+','+y0+' A'+rx+','+ry+' 0 0 '+(upper?1:0)+' '+x1+','+y0; }
    function num(id){ return id.replace(/^[UL][RL]_/,''); }
    function tooth(pp){
      var s=saved[pp.id]||'healthy', on=picked.indexOf(pp.id)>=0, i=info(pp.id);
      var lab=i.short+(i.name?' '+i.name:'')+': '+label(s);
      return '<g class="ta-t'+(on?' sel':'')+'" data-id="'+pp.id+'" tabindex="0" role="button" aria-label="'+lab.replace(/"/g,'')+'" aria-pressed="'+on+'" transform="translate('+pp.x+' '+pp.y+') rotate('+pp.rot+')">'+A.toothGroup(pp.id,s,{label:lab,selected:on})+'</g>';
    }
    function nums(arr){ return arr.map(function(pp){ return '<text x="'+pp.lx+'" y="'+pp.ly+'" text-anchor="middle" class="ta-num'+(picked.indexOf(pp.id)>=0?' sel':'')+'">'+num(pp.id)+'</text>'; }).join(''); }
    function block(arr,cy,upper,title){
      return '<g><ellipse cx="'+g.cx+'" cy="'+cy+'" rx="'+(g.rx-18)+'" ry="'+(g.ry-20)+'" fill="url(#ta-mouth)"/>'+
        '<path d="'+ring(cy,upper,30)+'" class="ta-bone" fill="none" stroke-width="120" stroke-linecap="round"/>'+
        '<path d="'+ring(cy,upper,3)+'" fill="none" stroke="url(#ta-gum)" stroke-width="26" stroke-linecap="round"/>'+
        arr.map(tooth).join('')+nums(arr)+
        '<text x="'+g.cx+'" y="'+(upper?cy-60:cy+70)+'" text-anchor="middle" class="ta-jawtitle">'+title+'</text></g>';
    }
    var tU=primary?T('\u0627\u0644\u0623\u0633\u0646\u0627\u0646 \u0627\u0644\u0644\u0628\u0646\u064a\u0629 \u0627\u0644\u0639\u0644\u0648\u064a\u0629','Upper primary teeth'):T('\u0627\u0644\u0641\u0643 \u0627\u0644\u0639\u0644\u0648\u064a','Upper jaw');
    var tL=primary?T('\u0627\u0644\u0623\u0633\u0646\u0627\u0646 \u0627\u0644\u0644\u0628\u0646\u064a\u0629 \u0627\u0644\u0633\u0641\u0644\u064a\u0629','Lower primary teeth'):T('\u0627\u0644\u0641\u0643 \u0627\u0644\u0633\u0641\u0644\u064a','Lower jaw');
    var sy=st.jaw==='lower'?450:22;
    return '<svg class="ta-svg" viewBox="'+vb.join(' ')+'" style="width:'+(st.zoom*100)+'%;aspect-ratio:'+vb[2]+' / '+vb[3]+'" xmlns="http://www.w3.org/2000/svg"><defs>'+A.TOOTH_DEFS+'</defs>'+
      (st.jaw!=='lower'?block(up,g.upCy,true,tU):'')+(st.jaw!=='upper'?block(lo,g.lowCy,false,tL):'')+
      '<text x="14" y="'+sy+'" class="ta-side">R</text><text x="746" y="'+sy+'" text-anchor="end" class="ta-side">L</text></svg>';
  }
  function renderJaws(kind,chartId,saved){
    var chart=document.getElementById(chartId); if(!chart) return;
    var wrap=chart.closest('.tooth-chart-wrapper'); if(!wrap) return;
    var cid='tcpJaws-'+kind, box=document.getElementById(cid);
    if(!box){ box=document.createElement('div'); box.id=cid; box.className='ta-wrap'; wrap.parentNode.insertBefore(box,wrap);
      box.addEventListener('click',function(e){ var t=e.target.closest&&e.target.closest('.ta-t'); if(t){ window.openToothModal(t.getAttribute('data-id')); return; } var b=e.target.closest&&e.target.closest('[data-jaw],[data-zoom]'); if(!b) return;
        if(b.getAttribute('data-jaw')) JS[kind].jaw=b.getAttribute('data-jaw'); else { var z=JS[kind].zoom; var a=b.getAttribute('data-zoom'); JS[kind].zoom=a==='fit'?1:Math.max(1,Math.min(3,z+(a==='in'?0.5:-0.5))); }
        renderJaws(kind,chartId,savedFromDom()); });
      box.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ var t=e.target.closest&&e.target.closest('.ta-t'); if(t){ e.preventDefault(); window.openToothModal(t.getAttribute('data-id')); } } });
    }
    var on=view==='jaws'; box.style.display=on?'':'none'; wrap.style.display=on?'none':'';
    if(!on) return;
    var sc=box.querySelector('.ta-scroll'), sl=sc?sc.scrollLeft:0, stp=sc?sc.scrollTop:0, st=JS[kind];
    var seg=[['both',T('\u0643\u0644\u0627 \u0627\u0644\u0641\u0643\u064a\u0646','Both jaws')],['upper',T('\u0627\u0644\u0639\u0644\u0648\u064a','Upper')],['lower',T('\u0627\u0644\u0633\u0641\u0644\u064a','Lower')]].map(function(x){ return '<button type="button" data-jaw="'+x[0]+'" class="'+(st.jaw===x[0]?'on':'')+'">'+x[1]+'</button>'; }).join('');
    box.innerHTML='<div class="ta-bar"><div class="ta-seg">'+seg+'</div><div class="ta-zoom"><button type="button" class="tcp-btn" data-zoom="out" aria-label="Zoom out"'+(st.zoom<=1?' disabled':'')+'><i class="fa-solid fa-magnifying-glass-minus"></i></button><span>'+Math.round(st.zoom*100)+'%</span><button type="button" class="tcp-btn" data-zoom="in" aria-label="Zoom in"'+(st.zoom>=3?' disabled':'')+'><i class="fa-solid fa-magnifying-glass-plus"></i></button><button type="button" class="tcp-btn" data-zoom="fit">'+T('\u0645\u0644\u0627\u0626\u0645','Fit')+'</button></div></div><div class="ta-scroll">'+jawsSvg(kind,saved)+'</div>';
    sc=box.querySelector('.ta-scroll'); if(sc){ sc.scrollLeft=sl; sc.scrollTop=stp; }
  }
  function renderJawsAll(){
    if(!window.ToothArt) return;
    var saved=savedFromDom();
    renderJaws('perm','toothChart',saved); renderJaws('prim','primaryToothChart',saved);
    var v=document.getElementById('tcpView'); if(v) Array.prototype.forEach.call(v.querySelectorAll('button'),function(b){ b.classList.toggle('on',b.getAttribute('data-v')===view); });
  }

  /* ---------- decorate teeth after each render ---------- */
  var busy=false;
  function decorate(){
    if(busy) return; busy=true;
    try{
      build();
      var used={};
      ['upperTeeth','lowerTeeth','primaryUpperTeeth','primaryLowerTeeth'].forEach(function(rid){
        var row=document.getElementById(rid); if(!row) return;
        var prevQ=null;
        Array.prototype.slice.call(row.children).forEach(function(el){
          if(!el.classList.contains('tooth')) return;
          var m=/openToothModal\('([^']+)'\)/.exec(el.getAttribute('onclick')||''); if(!m) return;
          var id=m[1]; el.setAttribute('data-tooth',id);
          var i=info(id); el.setAttribute('title',i.short+' - '+i.q+(i.name?' - '+i.name:'')); el.setAttribute('aria-label',el.title);
          var cls=(el.className.match(/tooth\s+(\S+)/)||[])[1]; if(cls && cls!=='healthy') used[cls]=(used[cls]||0)+1;
          var qk=/^[1-4]/.test(id)?id[0]:id.slice(0,2);
          if(qk!==prevQ){ prevQ=qk;
            if(!(el.previousElementSibling&&el.previousElementSibling.classList.contains('tcp-q'))){
              var ql=document.createElement('div'); ql.className='tcp-q'; ql.textContent=i.q; row.insertBefore(ql,el);
            }
          }
        });
      });
      var leg=document.getElementById('tcpLegend');
      if(leg){
        leg.innerHTML='';
        var keys=Object.keys(used); var all=['healthy'].concat(keys);
        all.forEach(function(k){ var c=document.createElement('span'); c.className='tcp-chip'; c.style.setProperty('--c',colorOf(k)); c.innerHTML='<span class="tcp-dot"></span><span></span>'; c.lastChild.textContent=label(k)+(k==='healthy'?'':' \u00d7'+used[k]); leg.appendChild(c); });
      }
      paintPicks(); refreshBar();
    }finally{ setTimeout(function(){ busy=false; },0); }
  }
  var mo=new MutationObserver(function(){ if(!busy) decorate(); });
  ['upperTeeth','lowerTeeth','primaryUpperTeeth','primaryLowerTeeth'].forEach(function(id){ var e=document.getElementById(id); if(e) mo.observe(e,{childList:true}); });
  new MutationObserver(text).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  decorate();
})();
