/* ============ Three.js 加载(本地优先) ============ */

function loadScript(u){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}

(async()=>{let ok=false;

  for(const u of ['/themes/vantage-theme/static/vendor/three.min.js','vendor/three.min.js','https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js','https://cdn.bootcdn.net/ajax/libs/three.js/r128/three.min.js','https://unpkg.com/three@0.128.0/build/three.min.js']){

    try{await loadScript(u);if(window.THREE){ok=true;break}}catch(e){}}

  if(!ok){document.getElementById('gfail').style.display='flex';return}

  initGlobe()})();



/* ============ 3D 地球(干净线框 + 国界 + 实心标记) ============ */

function initGlobe(){

const THREE=window.THREE;

const canvas=document.getElementById('globe');

const renderer=new THREE.WebGLRenderer({
  canvas,
  antialias:true,
  powerPreference:'high-performance',
  alpha:true,
  stencil:false,
  depth:true,
  preserveDrawingBuffer:false,
  logarithmicDepthBuffer:false
});

renderer.setPixelRatio(DPR_CAP);
/* 透明清屏 + 稳定合成，减少 alpha 闪烁 */
renderer.setClearColor(0x000000,0);
renderer.setClearAlpha(0);
renderer.autoClear=true;
/* 透明物体排序抖动是闪烁源之一：关掉，靠 renderOrder 固定 */
renderer.sortObjects=false;



const scene=new THREE.Scene();

const camera=new THREE.PerspectiveCamera(45,1,0.1,100);camera.position.set(0,0.15,3.1);

scene.add(new THREE.AmbientLight(0xffffff,0.32));

// 无平行光，避免球体贴光发亮



const R=1,Z=new THREE.Vector3(0,0,1);
// r128 有 MathUtils；若 CDN 版本异常则回退
const D=(THREE.MathUtils&&THREE.MathUtils.degToRad)||(THREE.Math&&THREE.Math.degToRad)||(function(d){return d*Math.PI/180;});

const earth=new THREE.Group();scene.add(earth);



/* border 提亮：国界要比经纬网更清楚；land/ocean 用于陆地贴图着色 */
const TP={dark:{sphere:0x0d1626,grat:0x2a4566,dot:0x6a96d0,fence:0x7da6e8,src:0xff5470,border:0xd0e4ff,land:0x1a3a5c,ocean:0x0a1220,stars:1},

          light:{sphere:0xdfe5ec,grat:0xb8c2ce,dot:0x7a8796,fence:0x1d2330,src:0xe0453b,border:0x1e2e48,land:0xc5d0dc,ocean:0xeef2f6,stars:0}};

const cur={sphere:new THREE.Color(),grat:new THREE.Color(),dot:new THREE.Color(),fence:new THREE.Color(),src:new THREE.Color(),border:new THREE.Color(),land:new THREE.Color(),ocean:new THREE.Color()};

const tgt={sphere:new THREE.Color(),grat:new THREE.Color(),dot:new THREE.Color(),fence:new THREE.Color(),src:new THREE.Color(),border:new THREE.Color(),land:new THREE.Color(),ocean:new THREE.Color()};

let stars=null,borderMat=null,borderLine=null,borderVisible=false,landTex=null,dotPoints=null,_landGeo=null,_mapPainting=false;

window.setGlobeTheme=n=>{const p=TP[n];tgt.sphere.set(p.sphere);tgt.grat.set(p.grat);tgt.dot.set(p.dot);tgt.fence.set(p.fence);tgt.src.set(p.src);tgt.border.set(p.border);tgt.land.set(p.land);tgt.ocean.set(p.ocean);if(stars)stars.visible=p.stars===1};

setGlobeTheme(themeName==='light'?'light':'dark');Object.keys(cur).forEach(k=>cur[k].copy(tgt[k]));



// 硬边圆点贴图(无软光晕)

function dotTex(){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');

  x.fillStyle='#fff';x.beginPath();x.arc(16,16,6.5,0,Math.PI*2);x.fill();return new THREE.CanvasTexture(c)}

const DT=dotTex();



// 球体(哑光 + 陆地贴图槽；polygonOffset 防与线框 z-fight 闪烁)

const SPH=lowPerf?64:96;

const sphereMat=new THREE.MeshBasicMaterial({
  color:0xffffff,
  map:null,
  transparent:false,
  depthWrite:true,
  depthTest:true
});
const sphere=new THREE.Mesh(new THREE.SphereGeometry(R,SPH,SPH),sphereMat);
sphere.renderOrder=0;
earth.add(sphere);

// 经纬网(更淡,衬托国界; 低配更稀疏)

const GSTEP=lowPerf?20:15, GSEG=lowPerf?48:72;

function latSeg(lat){const pts=[],φ=D(lat),rr=R*Math.cos(φ),y=R*Math.sin(φ);for(let a=0;a<=GSEG;a++){const t=a/GSEG*Math.PI*2;pts.push(rr*Math.cos(t),y,rr*Math.sin(t))}return pts}

function merSeg(lon){const pts=[],λ=D(lon);for(let a=0;a<=GSEG;a++){const t=a/GSEG*Math.PI-Math.PI/2;const rr=R*Math.cos(t),y=R*Math.sin(t);pts.push(rr*Math.cos(λ),y,rr*Math.sin(λ))}return pts}

const gPos=[];

for(let lat=-75;lat<=75;lat+=GSTEP){const s=latSeg(lat);for(let i=0;i<s.length-3;i+=3){gPos.push(s[i],s[i+1],s[i+2],s[i+3],s[i+4],s[i+5])}}

for(let lon=0;lon<360;lon+=GSTEP){const s=merSeg(lon);for(let i=0;i<s.length-3;i+=3){gPos.push(s[i],s[i+1],s[i+2],s[i+3],s[i+4],s[i+5])}}

const gratGeo=new THREE.BufferGeometry();gratGeo.setAttribute('position',new THREE.Float32BufferAttribute(gPos,3));

/* 经纬网更淡，衬托国界；略抬离球面防 z-fight */
const gratMat=new THREE.LineBasicMaterial({transparent:true,opacity:0.10,depthWrite:false,depthTest:true});
const gratLines=new THREE.LineSegments(gratGeo,gratMat);
/* 略抬起 + 不参与深度写，避免与球面 z-fight 闪线 */
gratLines.scale.setScalar(1.002);
gratLines.renderOrder=1;
earth.add(gratLines);

// 陆地点：先放斐波那契占位，GeoJSON 到位后替换为真实陆地采样
const N=DOT_N,phi=Math.PI*(3-Math.sqrt(5)),dPos=[];for(let i=0;i<N;i++){const y=1-(i/(N-1))*2,r=Math.sqrt(1-y*y),th=phi*i;dPos.push(r*Math.cos(th)*1.002,y*1.002,r*Math.sin(th)*1.002)}

const dotGeo=new THREE.BufferGeometry();dotGeo.setAttribute('position',new THREE.Float32BufferAttribute(dPos,3));

const dotMat=new THREE.PointsMaterial({size:0.012,sizeAttenuation:true,transparent:true,opacity:0.42,map:DT,depthWrite:false,depthTest:true});

dotPoints=new THREE.Points(dotGeo,dotMat);
dotPoints.renderOrder=2;
dotPoints.visible=false; /* 随机点会脏画面；真实地图用烘焙贴图 */
earth.add(dotPoints);

// 星空(仅深色主题,硬边小点)

{const sp=[],M=STAR_N;for(let i=0;i<M;i++){const r=8+Math.random()*4;const u=Math.random()*2-1;const a=Math.random()*Math.PI*2;const s=Math.sqrt(1-u*u);sp.push(s*Math.cos(a)*r,u*r,s*Math.sin(a)*r)}

const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));

stars=new THREE.Points(sg,new THREE.PointsMaterial({size:0.05,map:DT,transparent:true,opacity:0.6,depthWrite:false}));

scene.add(stars)}



function ll(lat,lon,r){const p=D(90-lat),t=D(lon);return new THREE.Vector3(r*Math.sin(p)*Math.cos(t),r*Math.cos(p),r*Math.sin(p)*Math.sin(t))}

// 平台(实心小球 + 细环,无发光)

const tg=ll(TARGET.lat,TARGET.lon,R*1.005);const fq=tg.clone().normalize();

const fence=new THREE.Group();

const pin=new THREE.Mesh(new THREE.SphereGeometry(0.022,16,16),new THREE.MeshBasicMaterial({color:0x7da6e8}));

pin.position.copy(tg);fence.add(pin);

const ring0=new THREE.Mesh(new THREE.TorusGeometry(0.05,0.004,12,44),new THREE.MeshBasicMaterial({transparent:true,opacity:0.6}));

ring0.position.copy(tg);ring0.quaternion.setFromUnitVectors(Z,fq);fence.add(ring0);

earth.add(fence);

// 选手(实心小球,无光晕sprite)

const srcMarkers=SRCS.map(s=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.016,10,10),new THREE.MeshBasicMaterial({color:0xff5470}));
  m.position.copy(ll(s.lat,s.lon,R*1.005));m.visible=false;earth.add(m);return m}); // 默认隐藏，无解题数据不显示假红点


const torusGeo=new THREE.TorusGeometry(0.045,0.005,12,44);



/* ---- 世界地图：陆地+国界烘焙进同一张 equirect 贴图（与 Three SphereGeometry UV 严格对齐） ---- */
/*
 * Three r128 SphereGeometry:
 *   x = -R cos(theta) sin(phi),  z = R sin(theta) sin(phi),  u = theta/(2pi)
 *   u=0 → -X(lon=±180), u=0.25 → +Z(lon=+90), u=0.5 → +X(lon=0)
 * 因此 canvas 经度必须用 u = (-lon+180)/360，不能用 (lon+180)/360（会东西镜像，国界对不齐）
 */
function lonLatToUV(lon, lat){
  const u = (((-lon) + 180) % 360 + 360) % 360 / 360;
  const v = (90 - lat) / 180; // canvas y：北在上
  return [u, v];
}

/**
 * @param geo GeoJSON
 * @param opts.showBorders 是否画国界（小卡片 false，全屏 true）
 */
function paintWorldMap(geo, opts){
  if(!geo || _mapPainting)return;
  opts = opts || {};
  const showBorders = !!(opts.showBorders != null ? opts.showBorders : borderVisible);
  _mapPainting=true;
  try{
    // 卡片用较低分辨率更快；全屏/带国界用高清
    const W = lowPerf ? (showBorders ? 2048 : 1024) : 4096; /* v44: 非低配统一 4K 贴图，卡片缩小清晰、全屏不重绘也清晰 */
    const H = W >> 1;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d', {alpha:false});
    // ocean
    x.fillStyle = '#' + cur.ocean.getHexString();
    x.fillRect(0, 0, W, H);

    const toXY = (lon, lat) => {
      const uv = lonLatToUV(lon, lat);
      return [uv[0] * W, uv[1] * H];
    };

    /* 把 ring 按经度跳变切段；并处理贴图左右接缝（u 跳变） */
    function splitRing(ring){
      if(!ring || ring.length < 2) return [];
      const segs = [[]];
      let lastU = null;
      for(let i=0;i<ring.length;i++){
        const p = ring[i]; if(!p) continue;
        const u = lonLatToUV(p[0], p[1])[0];
        if(lastU != null && Math.abs(u - lastU) > 0.5) segs.push([]);
        segs[segs.length-1].push(p);
        lastU = u;
      }
      return segs.filter(s => s.length >= 2);
    }

    function fillRing(ring){
      const segs = splitRing(ring);
      segs.forEach(seg => {
        x.beginPath();
        for(let i=0;i<seg.length;i++){
          const xy = toXY(seg[i][0], seg[i][1]);
          if(i===0) x.moveTo(xy[0], xy[1]); else x.lineTo(xy[0], xy[1]);
        }
        x.closePath();
        x.fill();
      });
    }

    function strokeRing(ring, lineW){
      const segs = splitRing(ring);
      x.lineWidth = lineW;
      x.lineJoin = 'round';
      x.lineCap = 'round';
      segs.forEach(seg => {
        x.beginPath();
        for(let i=0;i<seg.length;i++){
          const xy = toXY(seg[i][0], seg[i][1]);
          if(i===0) x.moveTo(xy[0], xy[1]); else x.lineTo(xy[0], xy[1]);
        }
        x.stroke();
      });
    }

    function walkFill(g){
      if(!g) return;
      if(g.type === 'Polygon'){
        if(g.coordinates && g.coordinates[0]) fillRing(g.coordinates[0]);
        for(let i=1;i<(g.coordinates||[]).length;i++){
          x.fillStyle = '#' + cur.ocean.getHexString();
          fillRing(g.coordinates[i]);
          x.fillStyle = '#' + cur.land.getHexString();
        }
      }else if(g.type === 'MultiPolygon'){
        (g.coordinates||[]).forEach(poly => {
          if(poly && poly[0]) fillRing(poly[0]);
          for(let i=1;i<(poly||[]).length;i++){
            x.fillStyle = '#' + cur.ocean.getHexString();
            fillRing(poly[i]);
            x.fillStyle = '#' + cur.land.getHexString();
          }
        });
      }
    }

    function walkStroke(g){
      if(!g) return;
      const rings = [];
      if(g.type === 'Polygon') (g.coordinates||[]).forEach(r => rings.push(r));
      else if(g.type === 'MultiPolygon') (g.coordinates||[]).forEach(poly => (poly||[]).forEach(r => rings.push(r)));
      else if(g.type === 'LineString') rings.push(g.coordinates);
      else if(g.type === 'MultiLineString') (g.coordinates||[]).forEach(r => rings.push(r));
      const lw = Math.max(1.1, W / 2400);
      rings.forEach(r => strokeRing(r, lw));
    }

    // 1) land fill（大陆轮廓）
    x.fillStyle = '#' + cur.land.getHexString();
    (geo.features||[]).forEach(f => walkFill(f.geometry));

    // 2) 国界：仅全屏显示；小卡片不画，保持干净
    if(showBorders){
      x.strokeStyle = '#' + cur.border.getHexString();
      x.globalAlpha = 0.92;
      (geo.features||[]).forEach(f => walkStroke(f.geometry));
      x.globalAlpha = 1;
    }

    // 3) soft graticule
    x.strokeStyle = '#' + cur.grat.getHexString();
    x.globalAlpha = showBorders ? 0.22 : 0.16;
    x.lineWidth = Math.max(0.6, W / 4000);
    for(let lat=-60; lat<=60; lat+=30){
      x.beginPath();
      for(let lon=-180; lon<=180; lon+=2){
        const xy = toXY(lon, lat);
        if(lon===-180) x.moveTo(xy[0], xy[1]); else x.lineTo(xy[0], xy[1]);
      }
      x.stroke();
    }
    for(let lon=-180; lon<180; lon+=30){
      x.beginPath();
      for(let lat=-90; lat<=90; lat+=2){
        const xy = toXY(lon, lat);
        if(lat===-90) x.moveTo(xy[0], xy[1]); else x.lineTo(xy[0], xy[1]);
      }
      x.stroke();
    }
    x.globalAlpha = 1;

    if(landTex){ try{landTex.dispose()}catch(e){} }
    landTex = new THREE.CanvasTexture(c);
    landTex.flipY = true;
    landTex.wrapS = THREE.ClampToEdgeWrapping;
    landTex.wrapT = THREE.ClampToEdgeWrapping;
    landTex.minFilter = THREE.LinearFilter;
    landTex.magFilter = THREE.LinearFilter;
    landTex.generateMipmaps = false;
    landTex.anisotropy = Math.min(8, (renderer.capabilities.getMaxAnisotropy && renderer.capabilities.getMaxAnisotropy()) || 4);
    landTex.needsUpdate = true;
    sphereMat.map = landTex;
    sphereMat.color.set(0xffffff);
    sphereMat.needsUpdate = true;
  }catch(err){
    try{console.warn('[globe map]', err)}catch(e){}
  }finally{
    _mapPainting=false;
  }
}

/* 兼容旧调用名：沿用当前 borderVisible */
function paintLandTexture(geo){ paintWorldMap(geo, {showBorders: borderVisible}); }

function buildBorders(geo){
  if(!geo || !geo.features) return false;
  _landGeo = geo;
  // 默认小卡片：只要陆地，不要国界线
  borderVisible = false;
  paintWorldMap(geo, {showBorders: false});

  if(borderLine){
    earth.remove(borderLine);
    try{ if(borderLine.geometry) borderLine.geometry.dispose(); }catch(e){}
    try{ if(borderMat) borderMat.dispose(); }catch(e){}
    borderLine=null; borderMat=null;
  }
  if(dotPoints){ dotPoints.visible=false; }
  if(typeof gratLines !== 'undefined' && gratLines){ gratLines.visible=false; }

  return true;
}

window.setGlobeMode=(o)=>{
  // 大小屏共用加载时的同一张陆地纹理，不再重绘/不切国界，
  // 避免放大/缩小时 paintWorldMap(4K) 卡主线程那一下。DPR 由 resize() 按 globeOpen 自动切。
  borderVisible = false;
};

const fsLoad=document.getElementById('fs-load');
if(fsLoad){fsLoad.style.display='none';fsLoad.textContent='';}

async function loadBorders(){
  const urls=[
    '/themes/vantage-theme/static/data/ne_110m_admin_0_countries.geojson',
    'data/ne_110m_admin_0_countries.geojson',
    'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson',
    'https://fastly.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson'
  ];
  for(const u of urls){
    try{
      const r = await fetch(u, {cache:'force-cache'});
      if(!r.ok) throw 0;
      const j = await r.json();
      if(j.type==='Topology') continue;
      if(buildBorders(j)) return;
    }catch(e){}
  }
}
loadBorders();


// 解题轨迹

const arcs=[];const AN=lowPerf?32:60;

window.makeArc=(s,type,blk)=>{if(arcs.length>=ARC_CAP){const o=arcs.shift();recArc(o)}

  const A=ll(s.lat,s.lon,R*1.004),B=tg.clone(),lift=0.3+Math.random()*0.14;

  const M=A.clone().add(B).normalize().multiplyScalar(R+lift);const curve=new THREE.QuadraticBezierCurve3(A,M,B);

  const pts=curve.getPoints(AN-1);const pos=new Float32Array(AN*3);

  for(let i=0;i<AN;i++){const p=pts[i];pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z}

  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));

  const col=new THREE.Color(type.c==='r'?0xff5470:type.c==='a'?0xffc46d:0x5b9cff);

  const cols=new Float32Array(AN*3);geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));

  const line=new THREE.Line(geo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));

  earth.add(line);

  const head=new THREE.Mesh(new THREE.SphereGeometry(0.02,10,10),new THREE.MeshBasicMaterial({color:col.getHex()}));

  earth.add(head);

  arcs.push({curve,geo,line,head,col,p:0,spd:0.012+Math.random()*0.005,blk})};

function recArc(a){earth.remove(a.line);earth.remove(a.head);a.geo.dispose();a.line.material.dispose();a.head.material.dispose()}

// 命中脉冲(细环,无发光)

const pulses=[];

function impact(blk){const col=blk?new THREE.Color(0x2bd4a0):new THREE.Color(0xffc46d);

  const ring=new THREE.Mesh(torusGeo,new THREE.MeshBasicMaterial({color:col.getHex(),transparent:true,depthWrite:false,opacity:0.9}));

  ring.position.copy(tg);ring.quaternion.setFromUnitVectors(Z,fq);earth.add(ring);pulses.push({m:ring,t:0,kind:'ring'})}

const ease=t=>1-Math.pow(1-t,3);



// 尺寸：填满容器，但 CSS 显示尺寸 ≡ 缓冲尺寸，禁止非等比拉伸（球永远是圆的）
function resize(force){
  if(!force && typeof globeAnim!=='undefined'&&globeAnim)return;
  const c=document.getElementById('globe');
  if(!force && c&&c.classList.contains('globe-flying'))return;
  const wrap=document.getElementById(globeOpen?'fs-wrap':'globe-wrap')||canvas.parentElement;
  const r=(wrap&&wrap.getBoundingClientRect&&wrap.getBoundingClientRect())||canvas.getBoundingClientRect();
  let bw=Math.max(0,Math.floor(r.width));
  let bh=Math.max(0,Math.floor(r.height));
  if(bw<32||bh<32){
    if(!resize._retry)resize._retry=0;
    if(resize._retry<15){resize._retry++;setTimeout(function(){if(window.globeResize)window.globeResize();},60);}
    return;
  }
  resize._retry=0;
  // 全屏/卡片：用容器完整宽高（相机 aspect 跟着变，球面投影仍是正圆）
  let w=bw, h=bh;
  const pr=globeOpen?DPR_FS:DPR_CAP;
  // 仅尺寸/像素比真正变化时才动 WebGL 缓冲（贵，会顿）；CSS 显示尺寸每帧都写。
  // 否则 _clearFly 清掉 inline width/height 后，此处因缓冲没变提前 return，
  // canvas 会以 buffer 原始尺寸(=CSS×DPR)显示 -> 全屏地球放大 1×DPR 倍且发糊。
  if(renderer.__w!==w||renderer.__h!==h||renderer.__pr!==pr){
    if(renderer.__pr!==pr)renderer.setPixelRatio(pr);
    renderer.__w=w;renderer.__h=h;renderer.__pr=pr;
    renderer.setSize(w,h,false);
  }
  canvas.style.width=w+'px';
  canvas.style.height=h+'px';
  canvas.style.maxWidth='none';
  canvas.style.maxHeight='none';
  canvas.style.flex='0 0 auto';
  camera.aspect=w/Math.max(1,h);
  camera.updateProjectionMatrix();
}

resize();window.globeResize=resize;
window.addEventListener('resize',function(){if(window.globeResize)window.globeResize();});

// 交互 + 空闲自动慢转
let rotY=0.6,rotX=-0.15,tY=0.6,tX=-0.15,drag=false,lx=0,ly=0,downX=0,downY=0,moved=false;
let vY=0,vX=0,userSpinUntil=0;
let dragNeedRender=false;
const DRAG_SENS=0.0105;
const AUTO_SPIN=0.10;   /* 恒定慢转，观感稳 */
const INERTIA=0.93;

canvas.style.touchAction='none';
canvas.addEventListener('pointerdown',e=>{
  if(e.button!=null&&e.button!==0)return;
  drag=true;moved=false;vY=0;vX=0;
  lx=downX=e.clientX;ly=downY=e.clientY;
  // 仅拖动时停自转，松手后很快恢复；国界始终可见，避免闪一下
  userSpinUntil=performance.now()+999999;
  try{canvas.setPointerCapture(e.pointerId)}catch(err){}
  canvas.style.cursor='grabbing';
  e.preventDefault();
});

canvas.addEventListener('pointermove',e=>{
  if(!drag)return;
  // movementX 在部分浏览器更稳；回退 client 差分
  let dx=(typeof e.movementX==='number'&&(e.movementX||e.movementY))?e.movementX:(e.clientX-lx);
  let dy=(typeof e.movementY==='number'&&(e.movementX||e.movementY))?e.movementY:(e.clientY-ly);
  // 捕获后偶发 0：仍用 client 差分
  if(dx===0&&dy===0){dx=e.clientX-lx;dy=e.clientY-ly;}
  if(Math.abs(e.clientX-downX)>2||Math.abs(e.clientY-downY)>2)moved=true;
  tY+=dx*DRAG_SENS;
  tX+=dy*DRAG_SENS;
  tX=Math.max(-1.2,Math.min(1.2,tX));
  // 1:1 跟手：立刻写旋转，不进缓动队列
  rotY=tY; rotX=tX;
  earth.rotation.y=rotY; earth.rotation.x=rotX;
  vY=dx*DRAG_SENS; vX=dy*DRAG_SENS;
  lx=e.clientX;ly=e.clientY;
  dragNeedRender=true;
});

function endDrag(e){
  if(!drag)return;
  drag=false;
  canvas.style.cursor='grab';
  // 松手 1.2s 后恢复自转（不再长时间停转）
  userSpinUntil=performance.now()+1200;
  if(!moved&&e){vY=0;vX=0;openGlobe(e);}
}
canvas.addEventListener('pointerup',e=>endDrag(e));
canvas.addEventListener('pointercancel',()=>{
  drag=false;canvas.style.cursor='grab';
});
canvas.addEventListener('pointerleave',()=>{/* capture 继续拖 */});

canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const k=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
  camera.position.z=Math.max(2.2,Math.min(5.5,camera.position.z+e.deltaY*k*0.0016));
  userSpinUntil=performance.now()+800;
  dragNeedRender=true;
},{passive:false});



// 视点坐标(按屏幕中心反算经纬度,供全屏 HUD)

const ray=new THREE.Raycaster();

function viewLatLon(){

  ray.setFromCamera({x:0,y:0},camera);

  const hits=ray.intersectObject(sphere,false);

  if(!hits.length)return null;

  const p=earth.worldToLocal(hits[0].point.clone());

  const lat=Math.asin(Math.max(-1,Math.min(1,p.y/R)))*180/Math.PI;

  const lon=Math.atan2(p.z,p.x)*180/Math.PI;

  return {lat,lon};

}

window._viewLL=viewLatLon;

window._camZ=()=>camera.position.z;



let tt=0,earthScale=1,earthScaleTarget=1;
let lastLoop=performance.now();
const FRAME_MIN=1000/FPS_CAP;
let colorsDirty=true; // 主题变化时再 lerp 材质色

// 主题切换时标记需要更新颜色
window.addEventListener('vantage-theme-change',()=>{colorsDirty=true;});
const _setTheme=window.setGlobeTheme;
/* 主题瞬间对齐（不经 lerp），避免切换时闪一下旧色 */
window._globeSnap=function(){
  try{
    Object.keys(cur).forEach(k=>{if(cur[k]&&cur[k].copy&&tgt[k])cur[k].copy(tgt[k]);});
    if(_landGeo) paintWorldMap(_landGeo, {showBorders: borderVisible});
    else if(sphereMat.map) sphereMat.color.set(0xffffff);
    else sphereMat.color.copy(cur.sphere);
    pin.material.color.copy(cur.fence);ring0.material.color.copy(cur.fence);
    srcMarkers.forEach(s=>s.material.color.copy(cur.src));
    colorsDirty=false;
  }catch(e){}
};

/* 主题切换：只 snap 一次贴图，不做每帧 lerp 重绘（重绘 4K 会卡闪） */
window.setGlobeTheme=function(n){
  if(_setTheme)_setTheme(n);
  // 立即对齐颜色并重绘一次地图（保持当前是否显示国界）
  try{
    Object.keys(cur).forEach(k=>{if(cur[k]&&cur[k].copy&&tgt[k])cur[k].copy(tgt[k]);});
    pin.material.color.copy(cur.fence);ring0.material.color.copy(cur.fence);
    srcMarkers.forEach(s=>s.material.color.copy(cur.src));
    if(_landGeo) paintWorldMap(_landGeo, {showBorders: borderVisible});
    colorsDirty=false;
  }catch(e){colorsDirty=true;}
};

function loop(ts){
  requestAnimationFrame(loop);
  try{
    if(document.hidden)return;
    const now = ts || performance.now();
    // 平滑 dt，限制尖峰，不做跳帧（跳帧会造成「卡一下」）
    let dt = (now - lastLoop) / 1000;
    if(dt <= 0) dt = 1/60;
    if(dt > 0.05) dt = 0.05; // 后台切回时别一把转飞
    lastLoop = now;
    tt += dt;

    if(drag){
      earth.rotation.y = rotY;
      earth.rotation.x = rotX;
      renderer.render(scene, camera);
      return;
    }

    // 仅标记色（针/弧）lerp；地图贴图不在动画环里重绘
    if(colorsDirty){
      const kc = 1 - Math.exp(-10 * dt);
      cur.fence.lerp(tgt.fence, kc);
      cur.src.lerp(tgt.src, kc);
      pin.material.color.copy(cur.fence);
      ring0.material.color.copy(cur.fence);
      srcMarkers.forEach(s => s.material.color.copy(cur.src));
      const dr = Math.abs(cur.fence.r - tgt.fence.r) + Math.abs(cur.src.r - tgt.src.r);
      if(dr < 1e-4) colorsDirty = false;
    }

    // 惯性衰减
    if(vY*vY + vX*vX > 1e-10){
      tY += vY; tX += vX;
      tX = Math.max(-1.2, Math.min(1.2, tX));
      const damp = Math.pow(INERTIA, dt * 60);
      vY *= damp; vX *= damp;
      if(Math.abs(vY) < 1e-5) vY = 0;
      if(Math.abs(vX) < 1e-5) vX = 0;
      rotY = tY; rotX = tX; // 惯性阶段跟手
    }else if(now > userSpinUntil){
      // 空闲：恒定角速度，零抖动
      tY += AUTO_SPIN * dt;
      rotY = tY;
      // 纬度只轻微回中，不抖
      rotX += (tX - rotX) * (1 - Math.exp(-6 * dt));
    }else{
      // 松手后短暂停转
      rotY = tY; rotX = tX;
    }

    earth.rotation.y = rotY;
    earth.rotation.x = rotX;
    if(stars && stars.visible) stars.rotation.y += 0.015 * dt;

    for(let i = arcs.length - 1; i >= 0; i--){
      const a = arcs[i];
      a.p += a.spd * 60 * dt;
      const e = ease(a.p);
      if(a.p < 1){
        a.head.position.copy(a.curve.getPoint(e));
        const ca = a.geo.attributes.color.array;
        for(let j = 0; j < AN; j++){
          const f = j / (AN - 1), d = e - f;
          const b = (d >= 0 && d < 0.18) ? (1 - d / 0.18) : 0;
          ca[j*3] = a.col.r * b; ca[j*3+1] = a.col.g * b; ca[j*3+2] = a.col.b * b;
        }
        a.geo.attributes.color.needsUpdate = true;
      }else{
        impact(a.blk); recArc(a); arcs.splice(i, 1);
      }
    }
    for(let i = pulses.length - 1; i >= 0; i--){
      const p = pulses[i];
      p.t += 2.4 * dt;
      if(p.kind === 'ring'){
        const sc = 1 + p.t * 2.4;
        p.m.scale.set(sc, sc, sc);
        p.m.material.opacity = 0.9 * (1 - p.t);
      }
      if(p.t >= 1){
        earth.remove(p.m);
        p.m.material.dispose();
        pulses.splice(i, 1);
      }
    }
    window._arcCount = arcs.length;
    renderer.render(scene, camera);
  }catch(err){
    if(!loop._errLogged){
      loop._errLogged = true;
      try{ console.error('[globe loop]', err); }catch(e){}
    }
  }
}
requestAnimationFrame(loop);

}
