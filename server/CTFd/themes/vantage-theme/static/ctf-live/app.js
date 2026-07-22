/* ============ 数据 ============ */

const TYPES=[{n:'提示注入',c:'r'},{n:'越狱攻击',c:'r'},{n:'敏感信息泄露',c:'a'},{n:'数据投毒',c:'r'},{n:'模型窃取',c:'a'},{n:'对抗样本',c:'b'}];

const SRCS=[{n:'上海',lat:31,lon:121},{n:'北京',lat:40,lon:116},{n:'广州',lat:23,lon:113},{n:'成都',lat:30,lon:104},{n:'深圳',lat:22,lon:114},{n:'西安',lat:34,lon:108},{n:'武汉',lat:30,lon:114},{n:'东京',lat:35,lon:139},{n:'纽约',lat:40,lon:-74},{n:'伦敦',lat:51,lon:0},{n:'悉尼',lat:-33,lon:151},{n:'新加坡',lat:1,lon:103}];

const TARGET={lat:36,lon:117,n:'平台'};

let blocked=0,attack=0,high=0,lat=12;



/* ============ 性能档位：清晰优先，拖动时用逻辑减负保流畅 ============ */

const HP=navigator.hardwareConcurrency||4, MEM=navigator.deviceMemory||4;

const lowPerf=(HP<=2)||(MEM<=2)||(/Android|iPhone|iPad/i.test(navigator.userAgent||''));

const DEV_DPR=Math.min(Math.max(devicePixelRatio||1,1),3);

/* 卡片 / 全屏都尽量贴合设备像素，避免发糊；上限防 3x 屏炸 GPU */
const DPR_CAP=lowPerf?Math.min(DEV_DPR,1.5):Math.min(DEV_DPR,2);

const DPR_FS=lowPerf?Math.min(DEV_DPR,1.75):Math.min(DEV_DPR,2.5);  /* 全屏更高清 */

const STAR_N=lowPerf?80:200;

const DOT_N=lowPerf?500:1000;

const FPS_CAP=lowPerf?50:60;

const ARC_CAP=lowPerf?3:5;



/* ============ 类型条 ============ */

const typesEl=document.getElementById('types');



/* ============ 时钟 ============ */

/* clock removed */


















/* ============ 主题：View Transitions 圆形扩开（真实页面，防闪白） ============ */
let themeName=(function(){try{const t=localStorage.getItem('vantage-theme')||'dark';return (t==='light'||t==='white')?'light':'dark';}catch(e){return 'dark';}})();
const root=document.documentElement,themeBtn=document.getElementById('themeBtn');
const THEME_BG={dark:'#0a0e17',light:'#f4f5f7'};
let __themeBusy=false;
function solidBg(t){return THEME_BG[t==='light'?'light':'dark'];}
function snapGlobe(){
  try{
    if(typeof window._globeSnap==='function')window._globeSnap();
  }catch(e){}
}
function applyTheme(next){
  themeName=next;
  const bg=solidBg(next);
  root.setAttribute('data-theme',next);
  root.style.backgroundColor=bg;
  root.style.colorScheme=next==='light'?'light':'dark';
  if(document.body)document.body.style.backgroundColor=bg;
  if(themeBtn)themeBtn.textContent=next==='dark'?'🌙':'☀️';
  try{localStorage.setItem('vantage-theme', next==='light'?'light':'dark');}catch(e){}
  if(window.setGlobeTheme)window.setGlobeTheme(next);
  snapGlobe();
  try{window.dispatchEvent(new CustomEvent('vantage-theme-change',{detail:{theme:next}}));}catch(e){}
}
function doThemeTransition(e){
  if(__themeBusy)return;
  if(e){try{e.preventDefault();e.stopPropagation();}catch(err){}}
  let x=(e&&typeof e.clientX==='number'&&e.clientX>0)?e.clientX:(innerWidth/2);
  let y=(e&&typeof e.clientY==='number'&&e.clientY>0)?e.clientY:(innerHeight/2);
  if(e&&e.currentTarget&&(x<2||y<2)){
    try{const rect=e.currentTarget.getBoundingClientRect();x=rect.left+rect.width/2;y=rect.top+rect.height/2;}catch(err){}
  }
  const next=themeName==='dark'?'light':'dark';
  const r=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+12);
  root.style.setProperty('--cx',x+'px');
  root.style.setProperty('--cy',y+'px');
  root.style.setProperty('--cr',r+'px');
  const go=()=>applyTheme(next);
  __themeBusy=true;
  root.classList.add('theme-switching');
  root.classList.remove('vt-rev');
  if(next==='dark')root.classList.add('vt-rev'); // 浅→深：收缩
  const done=()=>{root.classList.remove('theme-switching','vt-rev');__themeBusy=false;};
  if(typeof document.startViewTransition==='function'){
    try{
      const tr=document.startViewTransition(go);
      if(tr&&tr.finished)tr.finished.then(done).catch(done);
      else setTimeout(done,600);
      return;
    }catch(err){}
  }
  // 无 VT：有色涟漪
  const ov=document.createElement('div');
  ov.className='xu-theme-wipe '+(next==='light'?'to-light':'to-dark');
  ov.style.left=x+'px';ov.style.top=y+'px';
  document.body.appendChild(ov);
  requestAnimationFrame(()=>requestAnimationFrame(()=>ov.classList.add('on')));
  setTimeout(go,220);
  setTimeout(()=>{try{ov.remove();}catch(e){} done();},620);
}
root.setAttribute('data-theme',themeName);
root.style.backgroundColor=solidBg(themeName);
root.style.colorScheme=themeName==='light'?'light':'dark';
if(document.body)document.body.style.backgroundColor=solidBg(themeName);
if(themeBtn){themeBtn.textContent=themeName==='dark'?'🌙':'☀️';themeBtn.onclick=doThemeTransition;}
try{
  window.addEventListener('storage',function(e){
    if(e.key==='vantage-theme'&&e.newValue){
      const n=(e.newValue==='light'||e.newValue==='white')?'light':'dark';
      if(n!==themeName)applyTheme(n);
    }
  });
  window.addEventListener('pageshow',function(){
    try{
      const t=localStorage.getItem('vantage-theme')||'dark';
      const n=(t==='light'||t==='white')?'light':'dark';
      if(n!==themeName)applyTheme(n);
    }catch(e){}
  });
}catch(e){}

/* ============ 动态 ============ */

const alertsEl=document.getElementById('alerts'),alertCnt=document.getElementById('alert-cnt');



/* ============ 真实 CTF 数据 ============ */

window.makeArc=null;

let lastFeedSig='';

function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function rebuildTypes(cats){

  const el=document.getElementById('types'); if(!el)return;

  const keys=Object.keys(cats||{});

  if(!keys.length){el.innerHTML='<div style="color:var(--t3);font-size:13px;padding:8px">暂无分类</div>';return;}

  const mx=Math.max(...keys.map(k=>cats[k]),1);

  el.innerHTML=keys.map(k=>{

    const n=cats[k]||0, pct=Math.round(n/mx*100);

    return '<div class="type b"><div class="nm">'+escH(k)+'</div><div class="ct">'+n+' 题</div><div class="tr"><div class="fl" style="width:'+pct+'%"></div></div></div>';

  }).join('');

}

function renderFeed(feed){

  const el=document.getElementById('alerts'), cnt=document.getElementById('alert-cnt');

  if(!el)return;

  const list=feed||[];

  if(cnt)cnt.textContent=list.length+' 条';

  if(!list.length){

    el.innerHTML='<div style="color:var(--t3);text-align:center;padding:24px;font-size:13px">暂无解题记录</div>';

    return;

  }

  el.innerHTML=list.map(f=>'<div class="alert"><div class="pd"></div><div class="c"><div class="nm">'+escH(f.challenge||'')+'</div><div class="src"><b>'+escH(f.user||'选手')+'</b> 拿下'+(f.category?(' · '+escH(f.category)):'')+'</div></div><div class="r"><div class="st ok">已解出</div><div class="tm">'+escH((f.time||'').slice(11,19))+'</div></div></div>').join('');

}

function applyTrend(trend){

  if(!trend||!trend.submissions||typeof TL==='undefined')return;

  let sub=trend.submissions.slice(), ok=(trend.solves||[]).slice();

  while(sub.length<TL){sub.unshift(0);ok.unshift(0)}

  while(sub.length>TL){sub.shift();ok.shift()}

  trA=sub.map(n=>+n||0); trB=ok.map(n=>+n||0);

  if(typeof paintTrend==='function'){paintTrend(document.getElementById('trend'));}

  if(trendNowEl) trendNowEl.innerHTML='本小时提交 <b>'+(trA[TL-1]||0)+'</b> · 解出 '+(trB[TL-1]||0);

}

async function loadCtf(){

  try{

    const r=await fetch('/themes/vantage-theme/static/live-data.json?t='+Date.now(),{cache:'no-store'});

    if(!r.ok)return false;

    const j=await r.json(); if(!j||!j.ok)return false;

    blocked=+j.solves_total||0;

    attack=+j.users||0;

    high=+j.challenge_count||(j.challenges?j.challenges.length:0)||0;

    lat=+j.correct||0;

    rebuildTypes(j.categories||{});
    window.liveCats=j.categories||{};

    const sig=JSON.stringify(j.feed||[]);

    if(sig!==lastFeedSig){ lastFeedSig=sig; window.__ctfFeed=j.feed||[]; renderFeed(j.feed||[]); }

    if(j.trend) applyTrend(j.trend);

    if(eB)eB.textContent=blocked; if(eA)eA.textContent=attack; if(eH)eH.textContent=high; if(eLat)eLat.textContent=lat;
    if(rateText){const ts=+j.total_submissions||0; const rate=ts?Math.round((j.correct||0)*100/ts):0; rateText.textContent='正确率 '+rate+'% · 提交 '+ts;}

    if(typeof K!=='undefined'){K.b.v=blocked;K.a.v=attack;K.h.v=high;}

    return true;

  }catch(e){return false;}

}

setTimeout(function(){ loadCtf(); setInterval(loadCtf, 15000); }, 0);





/* ============ KPI 缓动(时间相关 + 变化才写 DOM,省 CPU) ============ */

const K={b:{v:0,d:0,s:-1},a:{v:0,d:0,s:-1},h:{v:0,d:0,s:-1}};

const eB=document.getElementById('k-blocked'),eA=document.getElementById('k-attack'),eH=document.getElementById('k-high'),

      eLat=document.getElementById('k-lat'),rateText=document.getElementById('rate-text');



/* no fake lat */

let lastLat=-1,lastT=performance.now();

function uiFrame(now){

  const t=now||performance.now();const dt=Math.min(0.05,(t-lastT)/1000);lastT=t;

  const k=1-Math.exp(-9*dt);

  K.b.d+=(K.b.v-K.b.d)*k;K.a.d+=(K.a.v-K.a.d)*k;K.h.d+=(K.h.v-K.h.d)*k;

  K.b.v=blocked;K.a.v=attack;K.h.v=high;

  let r;

  r=Math.round(K.b.d);if(r!==K.b.s){K.b.s=r;eB.textContent=r}

  r=Math.round(K.a.d);if(r!==K.a.s){K.a.s=r;eA.textContent=r}

  r=Math.round(K.h.d);if(r!==K.h.s){K.h.s=r;eH.textContent=r}

  if(lat!==lastLat){lastLat=lat;eLat.textContent=lat}

  requestAnimationFrame(uiFrame)}

requestAnimationFrame(uiFrame);



/* ============ 24 小时解题趋势图 (SVG, 结构只建一次, 每帧只改 d, 颜色走 CSS 变量) ============ */

const TL=24;let trA=[],trB=[];for(let i=0;i<TL;i++){trA.push(0);trB.push(0)}

const trendNowEl=document.getElementById('trend-now');

function trendMax(){let m=15;for(let i=0;i<TL;i++){if(trA[i]>m)m=trA[i];if(trB[i]>m)m=trB[i]}return m}

function buildPath(arr,fill,mxv){const pad=4;let d='';

  for(let i=0;i<TL;i++){const x=(i/(TL-1)*100).toFixed(2);const y=(100-pad-arr[i]/mxv*(100-2*pad)).toFixed(2);d+=(i?'L':'M')+x+' '+y+' '}

  if(fill){d+='L 100 '+(100-pad)+' L 0 '+(100-pad)+' Z'}

  return d}

function ensureTrend(svg){

  if(svg._t)return;

  const id=svg.id||'trend',NS='http://www.w3.org/2000/svg';

  const mk=(tag,attrs,cls)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(cls)e.setAttribute('class',cls);return e};

  const defs=mk('defs',{});

  const gA=mk('linearGradient',{id:id+'-gA',x1:'0',y1:'0',x2:'0',y2:'1'});

  gA.appendChild(mk('stop',{offset:'0',class:'sA0'}));gA.appendChild(mk('stop',{offset:'1',class:'sA1'}));

  const gB=mk('linearGradient',{id:id+'-gB',x1:'0',y1:'0',x2:'0',y2:'1'});

  gB.appendChild(mk('stop',{offset:'0',class:'sB0'}));gB.appendChild(mk('stop',{offset:'1',class:'sB1'}));

  defs.appendChild(gA);defs.appendChild(gB);svg.appendChild(defs);

  svg.appendChild(mk('line',{x1:'0',y1:'25',x2:'100',y2:'25'},'gr'));

  svg.appendChild(mk('line',{x1:'0',y1:'50',x2:'100',y2:'50'},'gr'));

  svg.appendChild(mk('line',{x1:'0',y1:'75',x2:'100',y2:'75'},'gr'));

  const bFill=mk('path',{fill:'url(#'+id+'-gB)',stroke:'none'});svg.appendChild(bFill);

  const aFill=mk('path',{fill:'url(#'+id+'-gA)',stroke:'none'});svg.appendChild(aFill);

  const bLine=mk('path',{},'bLine');svg.appendChild(bLine);

  const aLine=mk('path',{},'aLine');svg.appendChild(aLine);

  const now=mk('line',{x1:'100',y1:'2',x2:'100',y2:'98'},'now');svg.appendChild(now);

  svg._t={bFill,aFill,bLine,aLine};

}

function paintTrend(svg){

  if(!svg)return;ensureTrend(svg);

  const mxv=trendMax(),t=svg._t;

  t.bFill.setAttribute('d',buildPath(trB,true,mxv));

  t.aFill.setAttribute('d',buildPath(trA,true,mxv));

  t.bLine.setAttribute('d',buildPath(trB,false,mxv));

  t.aLine.setAttribute('d',buildPath(trA,false,mxv));

  if(svg.id==='trend'){trendNowEl.innerHTML='本小时提交 <b>'+trA[TL-1]+'</b> · 拦截 '+trB[TL-1]}

}

paintTrend(document.getElementById('trend'));

/* trend from live-data only */




/* ============ 全屏地球：FLIP transform-only，结束 settle 再 setSize ============ */

let globeOpen=false, globeAnim=false;

const globeFs=document.getElementById('globe-fs'), fsClose=document.getElementById('fs-close');

const fsWrap=document.getElementById('fs-wrap'), globeWrap=document.getElementById('globe-wrap');

const FLY_MS=360;



function _box(el){const r=el.getBoundingClientRect();return{l:r.left,t:r.top,w:Math.max(1,r.width),h:Math.max(1,r.height)};}

function _clearFly(c){

  c.classList.remove('globe-flying');

  ['position','left','top','width','height','zIndex','margin','transition','transform','transformOrigin','willChange','pointerEvents','boxShadow','maxWidth','maxHeight'].forEach(k=>c.style[k]='');

}

function _pin(c,b){

  c.classList.add('globe-flying');

  Object.assign(c.style,{position:'fixed',left:b.l+'px',top:b.t+'px',width:b.w+'px',height:b.h+'px',margin:'0',zIndex:'4000',

    boxShadow:'none',pointerEvents:'none',transition:'none',transformOrigin:'0 0',transform:'translate(0px,0px) scale(1,1)',willChange:'transform'});

  document.body.appendChild(c);

}

function _fly(c, from, to, done){

  _pin(c, from);

  void c.offsetWidth;

  // 按高度等比缩放：地球在卡片/全屏都填满高度(高度受限)，按高度缩放地球大小才连续不弹；
  // 宽度方向中心对齐(卡片侧透明留白/全屏侧透明溢出，canvas alpha 不可见)。
  const s=to.h/Math.max(1,from.h);
  const dx=(to.l+to.w/2)-(from.l+from.w*s/2);
  const dy=(to.t+to.h/2)-(from.t+from.h*s/2);

  requestAnimationFrame(function(){

    c.style.transition='transform '+FLY_MS+'ms cubic-bezier(.2,.85,.25,1)';

    c.style.transform='translate('+dx+'px,'+dy+'px) scale('+s+')';

  });

  var fin=false;

  function finish(){

    if(fin)return; fin=true;

    // settle：落到目标容器后立刻交给 resize 按真实比例设 buffer，不在这里非等比写死宽高
    c.style.transition='none';

    c.style.transform='none';

    c.style.left=to.l+'px'; c.style.top=to.t+'px';

    c.style.width=to.w+'px'; c.style.height=to.h+'px';

    done&&done();

  }

  c.addEventListener('transitionend', function te(ev){

    if(ev.propertyName==='transform'){c.removeEventListener('transitionend',te);finish();}

  });

  setTimeout(finish, FLY_MS+60);

}



function openGlobe(e){

  if(globeOpen||globeAnim)return;

  if(e){e.preventDefault();e.stopPropagation();}

  globeAnim=true;

  const canvas=document.getElementById('globe');

  // First：卡片内（先钉住，再开遮罩，避免顿一下）

  const first=_box(canvas);

  // 不预放大缓冲(消除点击顿)：飞行用卡片比例缓冲(buffer 比例=CSS 比例 -> 不拉长)，按高度等比缩放地球连续不弹；
  // 落位再切全屏比例(一次重分配，地球高度不变)。预放大到全屏比例会让飞行 buffer(2:1)≠CSS(卡片比例)拉长。
  globeOpen=true;
  if(window.setGlobeMode)window.setGlobeMode(true);

  _pin(canvas, first);

  globeFs.classList.add('open');

  requestAnimationFrame(function(){

    const last=_box(fsWrap);

    _fly(canvas, first, last, function(){

      fsWrap.appendChild(canvas);

      _clearFly(canvas);

      canvas.style.display='block';
      canvas.style.maxWidth='none';
      canvas.style.maxHeight='none';
      canvas.style.flex='0 0 auto';
      // 缓冲已在起飞前预放大、贴图已就绪，落位只搬容器 + force 校准
      globeAnim=false;
      if(window.globeResize)window.globeResize(true);
      userSpinUntil=performance.now()+300;
      requestAnimationFrame(function(){ if(window.globeResize)window.globeResize(true); });
      setTimeout(function(){ if(window.globeResize)window.globeResize(true); }, 60);

    });

  });

}

function closeGlobe(){

  if(!globeOpen||globeAnim)return;

  globeAnim=true;

  const canvas=document.getElementById('globe');

  const first=_box(canvas);

  _pin(canvas, first);

  if(window.setGlobeMode)window.setGlobeMode(false);

  globeFs.classList.remove('open');

  requestAnimationFrame(function(){

    const last=_box(globeWrap);

    _fly(canvas, first, last, function(){

      globeWrap.appendChild(canvas);

      _clearFly(canvas);

      canvas.style.display='block';
      canvas.style.maxWidth='none';
      canvas.style.maxHeight='none';
      canvas.style.flex='0 0 auto';
      // 落位用 force 同步缩回卡片缓冲（飞行用大缓冲缩回去，全程清晰）
      globeOpen=false;
      globeAnim=false;
      if(window.globeResize)window.globeResize(true);
      requestAnimationFrame(function(){ if(window.globeResize)window.globeResize(true); });
      setTimeout(function(){ if(window.globeResize)window.globeResize(true); }, 60);

    });

  });

}

document.getElementById('exp-globe').onclick=openGlobe;

document.getElementById('card-globe').onclick=(e)=>{if(e.target.closest('.exp'))return;openGlobe(e)};

fsClose.onclick=closeGlobe;

window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(globeOpen)closeGlobe();else if(modalBg.classList.contains('open'))closeModal()}});





/* ============ 全屏参数面板(HUD)更新 ============ */

const fsRate=document.getElementById('fs-rate'),fsAtk=document.getElementById('fs-atk'),fsHigh=document.getElementById('fs-high'),

      fsArc=document.getElementById('fs-arc'),fsThr=document.getElementById('fs-thr'),fsSrcsList=document.getElementById('fs-srcs-list'),

      fsLL=document.getElementById('fs-ll'),fsZoom=document.getElementById('fs-zoom');

function fmtLL(v){const a=Math.abs(v).toFixed(1);return (v<0?'-':'')+a+'°'}

setInterval(()=>{
  if(!globeOpen)return;
  // 与主面板同一套真实数
  const users = +((document.getElementById('k-attack')||{}).textContent||0)||attack||0;
  const chals = +((document.getElementById('k-high')||{}).textContent||0)||high||0;
  const solves = +((document.getElementById('k-blocked')||{}).textContent||0)||blocked||0;
  const correct = +((document.getElementById('k-lat')||{}).textContent||0)||lat||0;
  // 正确率：正确提交 / max(提交,1) —— 从 rate-text 解析或 0
  let rate = 0;
  const rt = (document.getElementById('rate-text')||{}).textContent||'';
  const m = rt.match(/正确率\s*(\d+)%/);
  if(m) rate = +m[1];
  else if(correct>0 && users>0) rate = Math.min(100, Math.round(correct));
  if(fsRate) fsRate.textContent = rate;
  if(fsAtk) fsAtk.textContent = users;
  if(fsHigh) fsHigh.textContent = chals;
  if(fsArc) fsArc.textContent = solves;
  if(fsThr) fsThr.textContent = correct;
  // 积分榜 TOP（来自 window.__ctfScoreboard）
  const board = window.__ctfScoreboard || [];
  if(fsSrcsList){
    if(!board.length){
      fsSrcsList.innerHTML = '<div class="fs-src" style="opacity:.65"><div class="nm">暂无上榜</div><div class="ct">—</div></div>';
    }else{
      const top = board.slice(0,5);
      const mx = Math.max(1, ...top.map(x=>+x.score||0));
      fsSrcsList.innerHTML = top.map(o=>{
        const name = (o.name||'选手').replace(/[<>]/g,'');
        const sc = +o.score||0;
        return '<div class="fs-src"><div class="nm">'+name+'</div><div class="ct">'+sc+'</div><div class="bar"><i style="width:'+(sc/mx*100)+'%"></i></div></div>';
      }).join('');
    }
  }
  // 视点 / 缩放
  const cz=window._camZ?window._camZ():3.2;
  if(fsZoom) fsZoom.textContent=(3.2/cz).toFixed(2)+'×';
  const llv=window._viewLL?window._viewLL():null;
  if(fsLL) fsLL.textContent=llv?fmtLL(llv.lat)+' · '+fmtLL(llv.lon):'— · —';
},400);




/* ============ 通用弹层（轻量居中淡入） ============ */

const modal=document.getElementById('modal'),modalBg=document.getElementById('modal-bg'),mClose=document.getElementById('m-close'),

      mTitle=document.getElementById('m-title'),mSub=document.getElementById('m-sub'),mBody=document.getElementById('m-body');

let mTrendOpen=false,modalClosing=false;

function openModal(srcEl,title,sub,buildBody){

  if(modalClosing)return;

  if(modalBg.classList.contains('open')){

    modal.classList.remove('open');

    modal.style.display='none';

    mBody.innerHTML='';mTrendOpen=false;

  }

  mTitle.textContent=title;mSub.textContent=sub;mBody.innerHTML=buildBody();

  modal.style.display='block';

  // 强制 reflow 后再加 open，触发 CSS 过渡

  modal.offsetWidth;

  modalBg.classList.add('open');

  modal.classList.add('open');

  document.body.classList.add('modal-open');

  setTimeout(()=>{const mc=document.getElementById('m-trend');if(mc)paintTrend(mc)},80);

}

function closeModal(){

  if(!modalBg.classList.contains('open')||modalClosing)return;

  modalClosing=true;

  mTrendOpen=false;

  modal.classList.remove('open');

  modalBg.classList.remove('open');

  document.body.classList.remove('modal-open');

  setTimeout(()=>{

    modal.style.display='none';mBody.innerHTML='';

    modalClosing=false;

  },280);

}

modalBg.onclick=closeModal;mClose.onclick=closeModal;



/* KPI modal */

document.getElementById('card-kpi').onclick=(e)=>{e.stopPropagation();

  openModal(e.currentTarget,'赛事概览','今日 00:00 至今 · 实时累计',()=>{

    const rate=attack?Math.round(blocked/attack*100):100;

    return `<div class="m-grid">

      <div class="m-stat up"><div class="l">累计解题</div><div class="v">${blocked}</div><div class="d">▲ 实时</div></div>

      <div class="m-stat b"><div class="l">注册用户</div><div class="v">${attack}</div><div class="d">实时累计</div></div>

      <div class="m-stat up"><div class="l">题目数量</div><div class="v">${high}</div><div class="d">开放中</div></div>

      <div class="m-stat down"><div class="l">正确提交</div><div class="v">${lat}<span style="font-size:16px;color:var(--t4)"> ms</span></div><div class="d">▼ 实时</div></div>

      <div class="m-stat" style="grid-column:1/3"><div class="l">综合正确率</div><div class="v" style="color:var(--green)">${rate}%</div><div class="d">正确提交 / 总提交</div></div>

    </div>`})};

/* Type modal — 占比 = 该类型 / 注册用户，进度条相对最大项 */

document.getElementById('card-type').onclick=(e)=>{e.stopPropagation();

  openModal(e.currentTarget,'题目分类分布','各分类题目数量',()=>{

    const cats=window.liveCats||{};

    const keys=Object.keys(cats);

    if(!keys.length){return '<div style="color:var(--t3);text-align:center;padding:40px">暂无分类</div>';}

    const vals=keys.map(k=>cats[k]||0);

    const mxv=Math.max(...vals,1), total=Math.max(vals.reduce((a,b)=>a+b,0),1);

    const colorFor={Web:'r',Misc:'a',Crypto:'b',Reverse:'r',Pwn:'a'};

    return keys.map((k)=>{

      const n=cats[k]||0, share=Math.round(n/total*100), bar=Math.round(n/mxv*100);

      const c=colorFor[k]||'b';

      return `<div class="m-type ${c}"><div class="nm">${escH(k)}</div><div class="ct">${n} 题 · ${share}%</div><div class="tr"><div class="fl" style="width:${bar}%"></div></div></div>`;

    }).join('');})};

/* Alert modal */

document.getElementById('card-alert').onclick=(e)=>{e.stopPropagation();
  openModal(e.currentTarget,'解题动态','最近解题记录',()=>{
    const list=window.__ctfFeed||[];
    const rows=list.slice(0,60).map(f=>`<div class="m-alert"><div class="pd"></div><div class="c"><div class="nm">${escH(f.challenge||'')}</div><div class="src"><b>${escH(f.user||'选手')}</b> 拿下${f.category?(' · '+escH(f.category)):''}</div></div><div class="r"><div class="st ok">已解出</div><div class="tm">${escH((f.time||'').slice(11,19))}</div></div></div>`).join('');
    return `<div class="m-list">`+(rows||'<div style="color:var(--t3);text-align:center;padding:40px">暂无解题记录</div>')+`</div>`})};

/* Trend modal */

document.getElementById('card-trend').onclick=(e)=>{e.stopPropagation();

  openModal(e.currentTarget,'24 小时解题趋势','提交量 vs 解出量 · 实时滚动',()=>{

    mTrendOpen=true;return `<svg id="m-trend" class="trend-svg" viewBox="0 0 100 100" preserveAspectRatio="none" style="height:280px;width:100%"></svg><div style="margin-top:12px;display:flex;gap:18px;font-size:12px;color:var(--t2)"><span style="display:flex;align-items:center;gap:6px"><i style="display:inline-block;width:14px;height:3px;border-radius:2px;background:var(--blue)"></i>提交量</span><span style="display:flex;align-items:center;gap:6px"><i style="display:inline-block;width:14px;height:3px;border-radius:2px;background:var(--green)"></i>解出量</span></div>`})};

// modal 内 trend 画布在 DOM 插入后绘制

const obs=new MutationObserver(()=>{const mc=document.getElementById('m-trend');if(mc&&!mc._painted){mc._painted=true;setTimeout(()=>paintTrend(mc),60)}});

obs.observe(mBody,{childList:true,subtree:true});



/* ============ 全局涟漪 ============ */

function ripple(e){

  const t=e.currentTarget;const r=t.getBoundingClientRect();

  const x=e.clientX-r.left,y=e.clientY-r.top;const sz=Math.max(r.width,r.height)*2.2;

  const s=document.createElement('span');s.className='ripple';

  s.style.cssText=`left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;margin-left:${-sz/2}px;margin-top:${-sz/2}px`;

  t.appendChild(s);requestAnimationFrame(()=>s.classList.add('go'));setTimeout(()=>s.remove(),650);

}

document.querySelectorAll('.kpi,.type,.tbtn').forEach(el=>{

  el.classList.add('ripple-host');el.addEventListener('pointerdown',ripple)});



/* ============ 品牌点击 ============ */

document.getElementById('brand').onclick=()=>{location.href='/challenges'};
