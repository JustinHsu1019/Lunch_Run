/* 一日外送員：第一視角 3D 街景（three.js）
   街道、建築、店家、紅綠燈、行道樹都來自 OpenStreetMap（資料 © OpenStreetMap 貢獻者），座標單位是公尺：x 往東、z 往南。
   角色、店內櫃台、吉祥物都是原創，沒有使用任何遊戲或店家的素材。 */
(function(){
const PAL = {ground:0xCFC6BC, walk:0xD9CDBF, road:0x5E5E62, roadMinor:0x7A7A7E, line:0xFFFFFF,
  bld:[0xFFFFFF,0xFFE3CC,0xFFD2B0,0xF2EDE8,0xE4DCD4,0xFFC9A3,0xD9D9DE], roof:[0xB8B0A8,0xA9A9AE,0xE8A57A,0x9A9A9A],
  grass:0xCFE8BC, tree:[0xB9D9A4,0xCFE8BC,0xA8CF94], trunk:0xB89A80, water:0xBFE3F5, main:0xFF8A3D, char:0x242424};
const P = {};   // 執行中的狀態
const lerp=(a,b,t)=>a+(b-a)*t;
function mat(c,o={}){ return new THREE.MeshLambertMaterial(Object.assign({color:c},o)) }
function textTex(lines,{w=512,h=128,bg='#242424',fg='#FFFFFF',accent='#FF8A3D',size=64,align='center'}={}){
  const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
  g.fillStyle=bg; g.fillRect(0,0,w,h);
  g.fillStyle=accent; g.fillRect(0,h-10,w,10);
  g.fillStyle=fg; g.textAlign=align; g.textBaseline='middle';
  const L=Array.isArray(lines)?lines:[lines];
  L.forEach((s,i)=>{ let fs=i?size*.42:size*(L.length>1?.8:1); g.font=`900 ${fs}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;
    while(g.measureText(s).width>w-30 && fs>14){ fs-=2; g.font=`900 ${fs}px "PingFang TC","Noto Sans TC",sans-serif` }
    g.fillText(s, align==='center'?w/2:20, L.length>1?(h-10)*(i?.76:.36):(h-10)/2) });
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; if('colorSpace' in t) t.colorSpace='srgb'; else t.encoding=THREE.sRGBEncoding; return t;
}
let winTex=null;
function windowTex(){
  if(winTex) return winTex;
  const c=document.createElement('canvas'); c.width=64; c.height=64; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,64,64);
  g.fillStyle='#E3E8EC'; g.fillRect(16,18,32,24); g.fillStyle='#F3F6F8'; g.fillRect(16,18,32,6); g.fillStyle='#ECE6E0'; g.fillRect(12,42,40,3);
  g.fillStyle='#EFE9E3'; g.fillRect(0,58,64,6);
  winTex=new THREE.CanvasTexture(c); winTex.wrapS=winTex.wrapT=THREE.RepeatWrapping; winTex.repeat.set(1/3.2,1/3.2);
  if('colorSpace' in winTex) winTex.colorSpace='srgb'; else winTex.encoding=THREE.sRGBEncoding;
  return winTex;
}
/* --- 道路：把折線變成有寬度的帶狀面 --- */
function ribbon(pts,w,y){
  const pos=[], idx=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)];
    let dx=b[0]-a[0], dz=b[1]-a[1]; const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
    const nx=-dz*w/2, nz=dx*w/2;
    pos.push(pts[i][0]+nx,y,pts[i][1]+nz, pts[i][0]-nx,y,pts[i][1]-nz);
    if(i){ const k=i*2; idx.push(k-2,k,k-1, k-1,k,k+1) }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function dashes(pts,y){ // 道路中線虛線
  const g=new THREE.Group(), m=mat(PAL.line);
  for(let i=1;i<pts.length;i++){
    const [x0,z0]=pts[i-1],[x1,z1]=pts[i], L=Math.hypot(x1-x0,z1-z0), n=Math.floor(L/6), ang=Math.atan2(x1-x0,z1-z0);
    for(let k=0;k<n;k++){ const t=(k+.5)/n, d=new THREE.Mesh(new THREE.PlaneGeometry(.18,2.4),m); d.rotation.x=-Math.PI/2; d.rotation.z=ang; d.position.set(lerp(x0,x1,t),y,lerp(z0,z1,t)); g.add(d) }
  }
  return g;
}
function shapeOf(pts){ const s=new THREE.Shape(); pts.forEach(([x,z],i)=> i?s.lineTo(x,-z):s.moveTo(x,-z)); return s }
/* --- 原創低多邊形人物 --- */
function person(o={}){
  const g=new THREE.Group(), sk=o.skin??0xF6D2B8, sh=o.shirt??0xFFFFFF, pa=o.pants??0x424242, hair=o.hair??0x242424;
  const leg=new THREE.CylinderGeometry(.09,.09,.75,8);
  const L=new THREE.Mesh(leg,mat(pa)), R=L.clone(); L.position.set(-.12,.38,0); R.position.set(.12,.38,0); g.add(L,R);
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.42,4,10),mat(sh)); body.position.y=1.02; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.3,16,12),mat(sk)); head.position.y=1.62; g.add(head);
  const hr=new THREE.Mesh(new THREE.SphereGeometry(.315,16,12,0,Math.PI*2,0,Math.PI*.55),mat(hair)); hr.position.y=1.64; hr.rotation.x=-.25; g.add(hr);
  const eyeM=mat(0x242424); [-.1,.1].forEach(x=>{ const e=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),eyeM); e.position.set(x,1.64,.28); g.add(e) });
  const blush=mat(0xFF9EB8); [-.17,.17].forEach(x=>{ const e=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),blush); e.scale.z=.4; e.position.set(x,1.56,.26); g.add(e) });
  const arm=new THREE.CapsuleGeometry(.07,.38,3,8);
  const aL=new THREE.Mesh(arm,mat(sh)), aR=aL.clone(); aL.position.set(-.36,1.08,0); aR.position.set(.36,1.08,0); g.add(aL,aR);
  if(o.bag){ const b=new THREE.Mesh(new THREE.BoxGeometry(.42,.48,.2),mat(o.bag)); b.position.set(0,1.05,-.3); g.add(b) }
  g.userData={L,R,aL,aR,phase:Math.random()*6};
  g.traverse(m=>{ if(m.isMesh){ m.castShadow=true } });
  return g;
}
function animPerson(p,t,walking,wave){
  const u=p.userData, s=walking?Math.sin(t*8+u.phase)*.5:0;
  u.L.rotation.x=s; u.R.rotation.x=-s; u.aL.rotation.x=-s*.8; u.aR.rotation.x=s*.8;
  if(wave){ u.aR.rotation.z=2.5+Math.sin(t*9+u.phase)*.35; u.aR.position.y=1.38; p.position.y=Math.abs(Math.sin(t*4+u.phase))*.06 }
}
function scooter(col){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(.5,.45,1.5),mat(col)); body.position.y=.55; g.add(body);
  const front=new THREE.Mesh(new THREE.BoxGeometry(.45,.8,.25),mat(col)); front.position.set(0,.85,.65); g.add(front);
  const wm=mat(0x242424); [.6,-.6].forEach(z=>{ const w=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.15,14),wm); w.rotation.z=Math.PI/2; w.position.set(0,.25,z); g.add(w) });
  const rider=person({shirt:[0x424242,0xFFFFFF,0xFF9EB8][Math.floor(Math.random()*3)]}); rider.scale.setScalar(.9); rider.position.set(0,.3,-.1);
  rider.userData.L.rotation.x=rider.userData.R.rotation.x=-1.3; rider.userData.aL.rotation.x=rider.userData.aR.rotation.x=-1.1; g.add(rider);
  const helm=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10,0,Math.PI*2,0,Math.PI*.6),mat(0xFFFFFF)); helm.position.set(0,1.82,-.1); g.add(helm);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),new THREE.MeshBasicMaterial({color:0xFFE9A8})); lamp.position.set(0,1.05,.8); g.add(lamp);
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true });
  return g;
}
function parked(col){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(.5,.45,1.5),mat(col)); body.position.y=.55; g.add(body);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(.42,.12,.7),mat(0x333333)); seat.position.set(0,.84,-.2); g.add(seat);
  const front=new THREE.Mesh(new THREE.BoxGeometry(.45,.8,.25),mat(col)); front.position.set(0,.85,.65); g.add(front);
  const bar=new THREE.Mesh(new THREE.BoxGeometry(.7,.06,.06),mat(0x333333)); bar.position.set(0,1.28,.68); g.add(bar);
  const wm=mat(0x242424); [.6,-.6].forEach(z=>{ const w=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.15,12),wm); w.rotation.z=Math.PI/2; w.position.set(0,.25,z); g.add(w) });
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true });
  return g;
}
function tree(x,z,s=1){
  const g=new THREE.Group();
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(.14*s,.2*s,2.2*s,7),mat(PAL.trunk)); tr.position.y=1.1*s; g.add(tr);
  const c=PAL.tree[Math.floor(Math.random()*3)];
  [[0,3.1,0,1.5],[.7,2.7,.3,1.05],[-.6,2.8,-.3,1.1]].forEach(([dx,dy,dz,r])=>{ const b=new THREE.Mesh(new THREE.IcosahedronGeometry(r*s,0),mat(c,{flatShading:true})); b.position.set(dx*s,dy*s,dz*s); g.add(b) });
  g.position.set(x,0,z); g.traverse(m=>{ if(m.isMesh) m.castShadow=true });
  return g;
}
function signal(x,z,face){
  const g=new THREE.Group(), pm=mat(0x5A5A5A);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,3.6,8),pm); pole.position.y=1.8; g.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,1.6),pm); arm.position.set(0,3.5,.75); g.add(arm);
  const box=new THREE.Mesh(new THREE.BoxGeometry(.4,1.15,.35),mat(0x333333)); box.position.set(0,3.2,1.5); g.add(box);
  const L={}; [['r',0xFF4D3D,.35],['y',0xFFC23D,0],['g',0x3DD68C,-.35]].forEach(([k,c,dy])=>{
    const m=new THREE.MeshBasicMaterial({color:0x2A2A2A}); const b=new THREE.Mesh(new THREE.CircleGeometry(.13,14),m); b.position.set(0,3.2+dy,1.5+.18); g.add(b); L[k]={m,c};
    const b2=b.clone(); b2.material=m; b2.rotation.y=Math.PI; b2.position.z=1.5-.18; g.add(b2) });
  // 行人號誌
  const ped=new THREE.Mesh(new THREE.BoxGeometry(.3,.5,.25),mat(0x333333)); ped.position.set(0,2.3,0); g.add(ped);
  const pm2=new THREE.MeshBasicMaterial({color:0x2A2A2A}); const pf=new THREE.Mesh(new THREE.PlaneGeometry(.22,.38),pm2); pf.position.set(0,2.3,.13); g.add(pf); const pb=pf.clone(); pb.rotation.y=Math.PI; pb.position.z=-.13; g.add(pb);
  g.position.set(x,0,z); g.rotation.y=face||0;
  g.userData={L,ped:pm2,off:Math.random()*20};
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true });
  return g;
}
function setSignal(s,state){ const {L,ped}=s.userData; ['r','y','g'].forEach(k=>L[k].m.color.setHex(k===state?L[k].c:0x2A2A2A)); ped.color.setHex(state==='r'?0x3DD68C:0xFF4D3D) }
/* --- 櫥窗裡看得到的店內（依店的種類畫） --- */
const intCache={};
function interiorTex(kind){
  const key=kind||'x'; if(intCache[key]) return intCache[key];
  const c=document.createElement('canvas'); c.width=512; c.height=256; const g=c.getContext('2d');
  const R=(x,y,w,h,col)=>{ g.fillStyle=col; g.fillRect(x,y,w,h) };
  R(0,0,512,256,'#FFF6EA'); R(0,180,512,76,'#E9DFD3');                 // 牆、地板
  if(key==='heiki'){
    R(0,20,512,46,'#242424'); g.fillStyle='#FF8A3D'; g.font='900 34px "PingFang TC","Noto Sans TC",sans-serif'; g.textAlign='center'; g.fillText('燒臘・便當',256,55);
    g.strokeStyle='#9A9AA0'; g.lineWidth=4; g.beginPath(); g.moveTo(30,80); g.lineTo(482,80); g.stroke();
    for(let i=0;i<9;i++){ const x=50+i*52; R(x-1,80,2,14,'#9A9AA0'); g.fillStyle=['#E86F1F','#FF8A3D','#FFC28F'][i%3]; g.beginPath(); g.ellipse(x,124,17,30,0,0,7); g.fill() }
    R(20,170,472,60,'#FFFFFF'); R(20,190,472,10,'#FF8A3D'); R(10,162,492,10,'#424242');
    g.fillStyle='#F6D2B8'; g.beginPath(); g.arc(400,140,16,0,7); g.fill(); R(384,154,32,20,'#FFFFFF');   // 師傅
  } else if(key==='便利商店'||key==='超市'||key==='藥妝'){
    for(let r=0;r<4;r++){ R(20,40+r*40,472,6,'#BDBDBD'); for(let i=0;i<22;i++) R(26+i*21,18+r*40,15,22,['#FF8A3D','#FFFFFF','#FFD2B0','#9A9AA0','#FF9EB8','#242424'][(i*3+r)%6]) }
    R(330,180,150,50,'#FFFFFF'); R(330,180,150,8,'#FF8A3D');
  } else if(key==='咖啡'||key==='甜點'||key==='麵包'){
    R(30,40,200,90,'#242424'); g.fillStyle='#FFFFFF'; for(let i=0;i<4;i++) g.fillRect(48,58+i*18,120+((i*37)%50),6);
    R(280,130,200,60,'#FFFFFF'); R(280,130,200,8,'#E4DCD4'); for(let i=0;i<5;i++){ g.fillStyle=['#FFD2B0','#FF8A3D','#FFE9D9'][i%3]; g.beginPath(); g.arc(305+i*38,120,13,0,7); g.fill() }
  } else if(key==='餐廳'||key==='速食'){
    R(40,30,160,70,'#242424'); g.fillStyle='#FF8A3D'; for(let i=0;i<3;i++) g.fillRect(56,46+i*18,100,8);
    for(let i=0;i<3;i++){ const x=80+i*150; R(x-40,150,80,8,'#FFFFFF'); R(x-4,158,8,40,'#BDBDBD'); g.fillStyle=['#FF9EB8','#424242','#FFD2B0'][i]; g.beginPath(); g.arc(x-50,140,12,0,7); g.fill(); R(x-62,152,24,30,['#FF9EB8','#424242','#FFD2B0'][i]) }
  } else {
    R(40,40,432,120,'#F0E8DE'); for(let i=0;i<5;i++) R(60+i*84,70,60,70,['#FFFFFF','#FFD2B0','#E4DCD4'][i%3]);
  }
  const grd=g.createLinearGradient(0,0,512,256); grd.addColorStop(0,'rgba(255,255,255,.35)'); grd.addColorStop(.5,'rgba(255,255,255,0)'); grd.addColorStop(1,'rgba(255,255,255,.2)'); g.fillStyle=grd; g.fillRect(0,0,512,256);  // 玻璃反光
  const t=new THREE.CanvasTexture(c); if('colorSpace' in t) t.colorSpace='srgb'; else t.encoding=THREE.sRGBEncoding; intCache[key]=t; return t;
}
/* --- 店面：招牌＋雨遮＋櫥窗 --- */
function storefront(name,kind,hot){
  const g=new THREE.Group();
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.4),new THREE.MeshBasicMaterial({map:interiorTex(hot?'heiki':kind)})); glass.position.set(0,1.3,.02); g.add(glass);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(4.9,.18,.1),mat(PAL.char)); frame.position.set(0,2.55,.05); g.add(frame);
  const aw=new THREE.Mesh(new THREE.BoxGeometry(5,.12,1.4),mat(hot?PAL.main:[0xFFFFFF,0xFFD2B0,0xE4DCD4,0xFF8A3D][name.length%4])); aw.position.set(0,2.95,.7); aw.rotation.x=.18; g.add(aw);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.1),new THREE.MeshBasicMaterial({map:textTex(kind?[name,kind]:[name],{bg:hot?'#FF8A3D':'#242424',fg:hot?'#242424':'#FFFFFF',accent:hot?'#242424':'#FF8A3D'})})); sg.position.set(0,3.75,.08); g.add(sg);
  // 側邊直立招牌（台灣街景常見）
  const vs=new THREE.Mesh(new THREE.BoxGeometry(.18,2.2,.8),mat(hot?PAL.main:0xFFFFFF)); vs.position.set(2.7,4.4,.6); g.add(vs);
  g.traverse(m=>{ if(m.isMesh) m.receiveShadow=true });
  return g;
}

/* ===== 街景細節：冷氣、鐵窗、陽台、鐵捲門、電線桿、路燈、路緣紅線、人孔蓋 ===== */
function inPoly(x,z,P){ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const [x0,z0]=P[j],[x1,z1]=P[i]; if((z0>z)!==(z1>z) && x<(x1-x0)*(z-z0)/(z1-z0)+x0) c=!c } return c }
function segDist(px,pz,a,b){ const dx=b[0]-a[0], dz=b[1]-a[1], L2=dx*dx+dz*dz||1, f=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/L2)); return Math.hypot(a[0]+dx*f-px,a[1]+dz*f-pz) }
function lineDist(px,pz,pts){ let m=1e9; for(let i=1;i<pts.length;i++) m=Math.min(m,segDist(px,pz,pts[i-1],pts[i])); return m }
function offsetPts(pts,d){ return pts.map((p,i)=>{ const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)]; let dx=b[0]-a[0], dz=b[1]-a[1]; const L=Math.hypot(dx,dz)||1; return [p[0]-dz/L*d, p[1]+dx/L*d] }) }
function canvasTex(w,h,draw,{rep=null,alpha=false}={}){
  const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); draw(g,w,h);
  const t=new THREE.CanvasTexture(c); if(rep){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep[0],rep[1]) }
  if('colorSpace' in t) t.colorSpace='srgb'; else t.encoding=THREE.sRGBEncoding; return t;
}
function instanced(geo,material,list){
  if(!list.length) return null;
  const m=new THREE.InstancedMesh(geo,material,list.length), o=new THREE.Object3D();
  list.forEach(([x,y,z,ry,sx=1,sy=1,sz=1],i)=>{ o.position.set(x,y,z); o.rotation.set(0,ry,0); o.scale.set(sx,sy,sz); o.updateMatrix(); m.setMatrixAt(i,o.matrix) });
  m.castShadow=true; m.receiveShadow=true; return m;
}
function buildDetails(scene,D){
  const route=D.r1||[], big=D.roads.filter(r=>r[0]==='r'&&r[1]>=8), near=(x,z,r)=>lineDist(x,z,route)<r;
  // 喜記在大路的哪一側：同一側的建築當作街屋（冷氣、鐵窗、鐵捲門），校園那側保持乾淨
  const H=D.heiki||[0,0];
  const sideOf=(x,z)=>{ let best=null; big.forEach(r=>{ const p=r[2]; for(let i=1;i<p.length;i++){ const d=segDist(x,z,p[i-1],p[i]); if(!best||d<best.d) best={d,a:p[i-1],b:p[i]} } });
    if(!best||best.d>70) return 0; const {a,b}=best; return Math.sign((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])) };
  const streetSide=sideOf(H[0],H[1]);
  const shopsXY=(D.shops||[]).map(s=>[s[0],s[1]]);
  // --- 貼圖 ---
  const acTex=canvasTex(64,48,(g,w,h)=>{ g.fillStyle='#F2F2F0'; g.fillRect(0,0,w,h); g.fillStyle='#9A9AA0'; g.beginPath(); g.arc(22,24,16,0,7); g.fill(); g.fillStyle='#C9C9CC'; g.beginPath(); g.arc(22,24,12,0,7); g.fill();
    g.strokeStyle='#8A8A90'; g.lineWidth=2; for(let i=0;i<4;i++){ g.beginPath(); g.moveTo(22,24); g.lineTo(22+Math.cos(i*1.57+.4)*12,24+Math.sin(i*1.57+.4)*12); g.stroke() }
    g.fillStyle='#D8D8DA'; for(let y=8;y<42;y+=4) g.fillRect(44,y,14,2) });
  const grilleTex=canvasTex(128,96,(g,w,h)=>{ g.clearRect(0,0,w,h); g.strokeStyle='#7A7F86'; g.lineWidth=5; g.strokeRect(3,3,w-6,h-6); g.lineWidth=3;
    for(let x=14;x<w;x+=12){ g.beginPath(); g.moveTo(x,3); g.lineTo(x,h-3); g.stroke() } g.beginPath(); g.moveTo(3,h/2); g.lineTo(w-3,h/2); g.stroke(); g.beginPath(); g.moveTo(3,22); g.lineTo(w-3,22); g.stroke() });
  const railTex=canvasTex(128,32,(g,w,h)=>{ g.clearRect(0,0,w,h); g.fillStyle='#E8E4DF'; g.fillRect(0,0,w,5); g.fillStyle='#A9A9AE'; for(let x=4;x<w;x+=10) g.fillRect(x,5,3,h-5) });
  const shutterTex=canvasTex(64,64,(g,w,h)=>{ g.fillStyle='#C9CDD2'; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=6){ g.fillStyle='#B5BAC0'; g.fillRect(0,y,w,2); g.fillStyle='#DADDE0'; g.fillRect(0,y+2,w,1) } },{rep:[1,1]});
  const manTex=canvasTex(64,64,(g)=>{ g.fillStyle='#55565A'; g.beginPath(); g.arc(32,32,30,0,7); g.fill(); g.strokeStyle='#6E6F74'; g.lineWidth=2; for(let r=8;r<30;r+=6){ g.beginPath(); g.arc(32,32,r,0,7); g.stroke() } },{alpha:true});
  const acM=[mat(0xEDEDEB),mat(0xEDEDEB),mat(0xE0E0DE),mat(0xD0D0CE),new THREE.MeshLambertMaterial({map:acTex}),mat(0xE0E0DE)];
  const grilleM=new THREE.MeshLambertMaterial({map:grilleTex,transparent:true,alphaTest:.4,side:THREE.DoubleSide});
  const railM=new THREE.MeshLambertMaterial({map:railTex,transparent:true,alphaTest:.4,side:THREE.DoubleSide});
  const shutterM=new THREE.MeshLambertMaterial({map:shutterTex});
  const AC=[], GR=[], SL=[], RL=[], SH=[], PIPE=[], SIGNB=[];
  const signCols=[0xFFFFFF,0xFFE3CC,0xFF8A3D,0x242424,0xFFD2B0];
  // --- 建築立面 ---
  D.bld.forEach(([h,ci,pts],bi)=>{
    if(pts.length<3) return;
    let cx=0,cz=0; pts.forEach(p=>{cx+=p[0];cz+=p[1]}); cx/=pts.length; cz/=pts.length;
    if(!near(cx,cz,70)) return;
    const street=streetSide && sideOf(cx,cz)===streetSide;
    const floors=Math.max(1,Math.floor(h/3.4));
    for(let i=0;i<pts.length;i++){
      const a=pts[i], b=pts[(i+1)%pts.length], dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz); if(L<3.5) continue;
      const ux=dx/L, uz=dz/L; let nx=uz, nz=-ux; const mx=(a[0]+b[0])/2, mz=(a[1]+b[1])/2;
      if(inPoly(mx+nx*.4,mz+nz*.4,pts)){ nx=-nx; nz=-nz }
      if(!near(mx,mz,45)) continue;
      const ry=Math.atan2(nx,nz), n=Math.floor(L/3.2);
      for(let k=0;k<n;k++){
        const t=(k+.5)/n, px=a[0]+dx*t, pz=a[1]+dz*t, seed=(bi*31+i*7+k*13)%17;
        const at=(o,y)=>[px+nx*o,y,pz+nz*o];
        if(street){
          // 一樓：沒有店面招牌的地方放鐵捲門
          if(!shopsXY.some(s=>Math.hypot(s[0]-px,s[1]-pz)<3.4)) SH.push([...at(.04,1.45),ry,2.8,2.9,1]);
          for(let f=1;f<floors;f++){
            const y=f*3.4+1.6;
            if(seed%5===0 && f<floors-1){ SL.push([...at(.5,y-1.45),ry,2.9,1,1]); RL.push([...at(1,y-.95),ry,2.9,1,1]) }
            else if((seed+f)%3!==2) GR.push([...at(.22,y),ry,1.7,1.3,1]);
            if((seed+f*3)%4<2) AC.push([...at(.2,y+(seed%2?.95:-1.05),).map((v,j)=>j===0?v+ux*.95:j===2?v+uz*.95:v),ry]);
          }
          if(seed%6===1 && floors>1) PIPE.push([...at(.08,h/2),ry,1,h,1]);
          if(seed%7===3 && floors>2) SIGNB.push([...at(.9,5.2+(seed%3)*1.2),ry+Math.PI/2,1,1,1,signCols[seed%5]]);
        } else if(floors>1 && seed%4===0){
          for(let f=1;f<floors;f++) AC.push([...at(.2,f*3.4+.6),ry]);
        }
      }
    }
  });
  [instanced(new THREE.BoxGeometry(.85,.6,.36),acM,AC), instanced(new THREE.PlaneGeometry(1,1),grilleM,GR), instanced(new THREE.BoxGeometry(1,.14,1),mat(0xE8E4DF),SL),
   instanced(new THREE.PlaneGeometry(1,1),railM,RL), instanced(new THREE.PlaneGeometry(1,1),shutterM,SH), instanced(new THREE.CylinderGeometry(.06,.06,1,6),mat(0xB0B0B4),PIPE)].forEach(m=>m&&scene.add(m));
  // 直立招牌（街屋二樓以上）
  SIGNB.forEach(([x,y,z,ry,,,,col])=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(.16,2.2,.9),mat(col)); m.position.set(x,y,z); m.rotation.y=ry; m.castShadow=true; scene.add(m) });
  // --- 大路：路緣紅線、白色邊線、人孔蓋、路燈 ---
  const lamp=[], lampHead=[], man=[];
  big.forEach(([,w,pts])=>{
    if(!pts.some(p=>near(p[0],p[1],140))) return;
    [1,-1].forEach(sd=>{
      const curb=new THREE.Mesh(ribbon(offsetPts(pts,sd*(w/2+.12)),.24,.09),mat(sd>0?0xE8574A:0xEDE6DD)); curb.receiveShadow=true; scene.add(curb);
      const edge=new THREE.Mesh(ribbon(offsetPts(pts,sd*(w/2-.5)),.14,.065),mat(0xFFFFFF)); scene.add(edge);
    });
    let acc=0;
    for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i], L=Math.hypot(b[0]-a[0],b[1]-a[1]), ux=(b[0]-a[0])/(L||1), uz=(b[1]-a[1])/(L||1);
      for(let s=(26-acc%26)%26; s<L; s+=26){ const x=a[0]+ux*s, z=a[1]+uz*s; if(!near(x,z,140)) continue;
        const sd=((acc+s)/26|0)%2?1:-1, ox=-uz*sd*(w/2+.9), oz=ux*sd*(w/2+.9), ry=Math.atan2(-ox,-oz);
        lamp.push([x+ox,3.5,z+oz,ry]); lampHead.push([x+ox-ox/Math.hypot(ox,oz)*1.3,6.85,z+oz-oz/Math.hypot(ox,oz)*1.3,ry]);
        man.push([x+uz*w*.22,.07,z-ux*w*.22,0]) }
      acc+=L }
  });
  [instanced(new THREE.CylinderGeometry(.09,.13,7,8),mat(0x8A8E94),lamp), instanced(new THREE.BoxGeometry(.35,.18,1.6),[mat(0x8A8E94),mat(0x8A8E94),mat(0x8A8E94),new THREE.MeshBasicMaterial({color:0xFFF6DD}),mat(0x8A8E94),mat(0x8A8E94)],lampHead)].forEach(m=>m&&scene.add(m));
  const mm=instanced(new THREE.CircleGeometry(.45,18).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({map:manTex,transparent:true}),man); if(mm){ mm.castShadow=false; scene.add(mm) }
  // --- 街屋這側的巷子：電線桿＋電線 ---
  const wireM=new THREE.LineBasicMaterial({color:0x3A3A3A}), poles=[];
  D.roads.filter(r=>r[0]==='r'&&r[1]<8&&r[1]>=4).forEach(([,w,pts])=>{
    if(!pts.some(p=>near(p[0],p[1],90))) return;
    const line=[]; let acc=0;
    for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i], L=Math.hypot(b[0]-a[0],b[1]-a[1]), ux=(b[0]-a[0])/(L||1), uz=(b[1]-a[1])/(L||1);
      for(let s=(22-acc%22)%22; s<L; s+=22){ const x=a[0]+ux*s-uz*(w/2+.4), z=a[1]+uz*s+ux*(w/2+.4);
        if(!near(x,z,90) || (streetSide && sideOf(x,z)!==streetSide) || D.bld.some(B=>inPoly(x,z,B[2])) || lineDist(x,z,route)<1.2) { if(line.length>1) poles.push(line.splice(0)); else line.length=0; continue }
        line.push([x,z]) }
      acc+=L }
    if(line.length) poles.push(line);
  });
  const poleG=new THREE.CylinderGeometry(.12,.16,8.5,8), poleM=mat(0x9C9890), barG=new THREE.BoxGeometry(1.6,.1,.1), tfG=new THREE.CylinderGeometry(.28,.28,.8,10);
  poles.forEach(line=>{
    line.forEach(([x,z],i)=>{ const p=new THREE.Mesh(poleG,poleM); p.position.set(x,4.25,z); p.castShadow=true; scene.add(p);
      const nx=line[Math.min(i+1,line.length-1)], pv=line[Math.max(i-1,0)], ry=Math.atan2(nx[0]-pv[0],nx[1]-pv[1])+Math.PI/2;
      const bar=new THREE.Mesh(barG,poleM); bar.position.set(x,7.9,z); bar.rotation.y=ry; scene.add(bar);
      if(i%3===1){ const tf=new THREE.Mesh(tfG,mat(0x8E9196)); tf.position.set(x+.35,6.6,z); tf.castShadow=true; scene.add(tf) } });
    for(let k of [-.7,0,.7]) for(let i=1;i<line.length;i++){ const [x0,z0]=line[i-1],[x1,z1]=line[i], L=Math.hypot(x1-x0,z1-z0), ox=-(z1-z0)/L*k, oz=(x1-x0)/L*k, v=[];
      for(let s=0;s<=8;s++){ const t=s/8; v.push(new THREE.Vector3(lerp(x0,x1,t)+ox,7.9-Math.sin(t*Math.PI)*.55,lerp(z0,z1,t)+oz)) }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v),wireM)) }
  });
  // --- 喜記門口：立牌菜單、保溫袋外送員等餐 ---
  const hs=(D.shops||[]).find(s=>s[5]);
  if(hs){ const [x,z,ang]=hs, f=new THREE.Group();
    const board=new THREE.Mesh(new THREE.PlaneGeometry(.8,1.1),new THREE.MeshBasicMaterial({map:canvasTex(160,220,(g,w,h)=>{ g.fillStyle='#242424'; g.fillRect(0,0,w,h); g.fillStyle='#FF8A3D'; g.fillRect(0,0,w,34);
      g.fillStyle='#242424'; g.font='900 22px "PingFang TC","Noto Sans TC",sans-serif'; g.textAlign='center'; g.fillText('今日燒臘',w/2,25);
      g.fillStyle='#FFFFFF'; g.font='700 20px "PingFang TC","Noto Sans TC",sans-serif'; ['叉燒飯','燒肉飯','油雞飯','雙拼飯','三寶飯'].forEach((s,i)=>g.fillText(s,w/2,72+i*30)) })}));
    board.position.set(0,.75,.06); board.rotation.x=-.12; const back=new THREE.Mesh(new THREE.BoxGeometry(.86,1.2,.05),mat(0x5A4A40)); back.position.set(0,.72,0); back.rotation.x=-.12; back.castShadow=true;
    f.add(back,board); f.position.set(x+Math.cos(ang)*-3.3+Math.sin(ang)*1.6,0,z-Math.sin(ang)*-3.3+Math.cos(ang)*1.6); f.rotation.y=ang+.35; scene.add(f);
    // 雨遮下掛兩盞小燈籠
    [-2.1,2.1].forEach(o=>{ const g=new THREE.Group(), body=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshBasicMaterial({color:0xE8573D})); body.scale.y=1.3; body.position.y=-.32; g.add(body);
      const cord=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.2,4),mat(0x242424)); cord.position.y=-.1; g.add(cord);
      [.2,-.2].forEach(dy=>{ const cap=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.04,10),mat(0x242424)); cap.position.y=-.32+dy*.95; g.add(cap) });
      g.position.set(x+Math.cos(ang)*o+Math.sin(ang)*1.15,2.85,z-Math.sin(ang)*o+Math.cos(ang)*1.15); scene.add(g) }) }
}

/* ===== 好玩的部分：對話泡泡、路上彩蛋（狗、貓、鴿子、同學、機車騎士） ===== */
function bubble(text,{bg='#FFFFFF',fg='#242424',h=.62}={}){
  const fs=44, pad=26, c=document.createElement('canvas'), g=c.getContext('2d');
  g.font=`900 ${fs}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;
  const w=Math.min(900,Math.ceil(g.measureText(text).width)+pad*2), H=fs+pad*2+22; c.width=w; c.height=H;
  g.fillStyle=bg; g.strokeStyle='#242424'; g.lineWidth=6; const r=30, bh=H-22;
  g.beginPath(); g.moveTo(r,3); g.lineTo(w-r,3); g.quadraticCurveTo(w-3,3,w-3,r); g.lineTo(w-3,bh-r); g.quadraticCurveTo(w-3,bh,w-r,bh);
  g.lineTo(w/2+16,bh); g.lineTo(w/2,H-3); g.lineTo(w/2-16,bh); g.lineTo(r,bh); g.quadraticCurveTo(3,bh,3,bh-r); g.lineTo(3,r); g.quadraticCurveTo(3,3,r,3); g.closePath(); g.fill(); g.stroke();
  g.fillStyle=fg; g.font=`900 ${fs}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(text,w/2,bh/2+2);
  const t=new THREE.CanvasTexture(c); if('colorSpace' in t) t.colorSpace='srgb'; else t.encoding=THREE.sRGBEncoding;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true})); s.scale.set(h*w/H,h,1); s.renderOrder=10; s.userData.base=h; return s;
}
function dog(){ const g=new THREE.Group(), fur=mat(0xE8C8A0), dark=mat(0x5A4A40);
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.55,4,10),fur); body.rotation.x=Math.PI/2; body.position.y=.24; g.add(body);
  const head=new THREE.Group(); const hd=new THREE.Mesh(new THREE.SphereGeometry(.2,12,10),fur); head.add(hd);
  const nose=new THREE.Mesh(new THREE.BoxGeometry(.13,.1,.14),fur); nose.position.set(0,-.04,.18); head.add(nose);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),dark); tip.position.set(0,-.02,.26); head.add(tip);
  [-.12,.12].forEach(x=>{ const e=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,4),dark); e.position.set(x,.18,-.02); e.rotation.z=x>0?-.4:.4; head.add(e);
    const ey=new THREE.Mesh(new THREE.BoxGeometry(.06,.012,.01),dark); ey.position.set(x*.6,.03,.19); head.add(ey) });   // 瞇著眼睡覺
  head.position.set(0,.3,.42); g.add(head);
  const tail=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.3,6),fur); tail.position.set(.1,.3,-.45); tail.rotation.x=-1.0; g.add(tail);
  [[-.14,.3],[.14,.3],[-.14,-.25],[.14,-.25]].forEach(([x,z])=>{ const l=new THREE.Mesh(new THREE.BoxGeometry(.1,.08,.26),fur); l.position.set(x,.04,z+.08); g.add(l) });
  g.userData={tail,head}; g.traverse(m=>m.isMesh&&(m.castShadow=true)); return g }
function cat(){ const g=new THREE.Group(), fur=mat(0xFF9E5A), w=mat(0xFFFFFF);
  const body=new THREE.Mesh(new THREE.SphereGeometry(.2,12,10),fur); body.scale.set(1,.75,1.4); body.position.y=.15; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),fur); head.position.set(0,.28,.24); g.add(head);
  const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),w); muzzle.position.set(0,.25,.35); g.add(muzzle);
  [-.07,.07].forEach(x=>{ const e=new THREE.Mesh(new THREE.ConeGeometry(.045,.1,4),fur); e.position.set(x,.4,.22); g.add(e) });
  const tail=new THREE.Mesh(new THREE.TorusGeometry(.16,.03,6,12,Math.PI),fur); tail.position.set(.12,.12,-.2); tail.rotation.y=Math.PI/2; g.add(tail);
  g.userData={tail}; g.traverse(m=>m.isMesh&&(m.castShadow=true)); return g }
function pigeons(){ const g=new THREE.Group(), list=[];
  for(let i=0;i<6;i++){ const b=new THREE.Group(); const body=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),mat(0x9A9AA6)); body.scale.set(.8,.8,1.3); body.position.y=.14; b.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.065,8,6),mat(0x6E7A8A)); head.position.set(0,.26,.12); b.add(head);
    const beak=new THREE.Mesh(new THREE.ConeGeometry(.02,.05,4),mat(0xFFC28F)); beak.rotation.x=Math.PI/2; beak.position.set(0,.25,.19); b.add(beak);
    const wl=new THREE.Mesh(new THREE.BoxGeometry(.2,.02,.14),mat(0x8A8A96)); wl.position.set(-.12,.18,0); const wr=wl.clone(); wr.position.x=.12; b.add(wl,wr);
    b.position.set(Math.cos(i*2.4)*(.5+i*.15),0,Math.sin(i*2.4)*(.5+i*.15)); b.rotation.y=i*1.3; b.userData={wl,wr,vx:Math.cos(i*2.4)*1.5,vz:Math.sin(i*2.4)*1.5,ph:i}; g.add(b); list.push(b) }
  g.userData.birds=list; g.traverse(m=>m.isMesh&&(m.castShadow=true)); return g }
function eggProp(who){
  if(who==='dog') return {obj:dog(), by:1.1};
  if(who==='cat'){ const g=new THREE.Group(), s=parked(0xFFFFFF); g.add(s); const c=cat(); c.position.set(0,.9,-.2); g.add(c); g.userData.cat=c; return {obj:g, by:1.9} }
  if(who==='pigeons') return {obj:pigeons(), by:1.2};
  if(who==='rider'){ const s=scooter(0xFF8A3D); return {obj:s, by:2.5} }
  const p=person({shirt:[0xFF9EB8,0xFFD2B0,0xFFFFFF][who.length%3],hair:0x242424,bag:0xFF8A3D}); return {obj:p, by:2.3};
}
// 在路線第 d 公尺旁邊找放道具的位置：靠店家、靠大馬路，或離建築最遠的一側
function eggSpot(route,d,side,off){
  const [x,z,a]=along(route,Math.max(0,Math.min(plen(route),d))), nx=Math.cos(a), nz=-Math.sin(a), D=D3();
  const cands=[1,-1].map(s=>[x+nx*off*s,z+nz*off*s]);
  const score=([px,pz])=>{
    if(D.bld.some(B=>inPoly(px,pz,B[2]))) return -1e9;
    if(side&&side.startsWith('shop:')){ const sh=(D.shops||[]).find(s=>s[3].includes(side.slice(5))); if(sh) return -Math.hypot(sh[0]-px,sh[1]-pz) }
    const bigs=D.roads.filter(r=>r[0]==='r'&&r[1]>=8), rd=Math.min(...bigs.map(r=>lineDist(px,pz,r[2])-r[1]/2));
    if(side==='road') return -Math.abs(rd-1.2);
    let m=1e9; D.bld.forEach(B=>{ if(Math.hypot(B[2][0][0]-px,B[2][0][1]-pz)<80) m=Math.min(m,lineDist(px,pz,B[2].concat([B[2][0]]))) }); return Math.min(m,6)+(rd<0?-5:0);
  };
  return score(cands[0])>=score(cands[1])?cands[0]:cands[1];
}
function clearEggs(){ (P.eggs||[]).forEach(e=>e.obj.parent&&e.obj.parent.remove(e.obj)); P.eggs=[] }
function spawnEggs(route,list){
  clearEggs(); const L=plen(route);
  const shopD=name=>{ const sh=(D3().shops||[]).find(s=>s[3].includes(name)); if(!sh) return L/2; let best=[1e9,0], acc=0;
    for(let i=1;i<route.length;i++){ const a=route[i-1], b=route[i], dx=b[0]-a[0], dz=b[1]-a[1], L2=dx*dx+dz*dz||1, f=Math.max(0,Math.min(1,((sh[0]-a[0])*dx+(sh[1]-a[1])*dz)/L2)), dd=Math.hypot(a[0]+dx*f-sh[0],a[1]+dz*f-sh[1]);
      if(dd<best[0]) best=[dd,acc+f*Math.sqrt(L2)]; acc+=Math.sqrt(L2) } return best[1] };
  P.look=null; P.eggs=(list||[]).map(e=>{ const d=typeof e.d==='string'?shopD(e.d.slice(5)):e.d<0?L+e.d:e.d, {obj,by}=eggProp(e.who), [x,z]=eggSpot(route,d,e.side,e.off||(e.who==='rider'?2.8:2.3));
    const [rx,rz]=along(route,d); obj.position.set(x,0,z); obj.rotation.y=Math.atan2(rx-x,rz-z)+(e.who==='rider'?Math.PI/2:0);
    const b=bubble(e.say); b.position.set(0,by,0); b.visible=false; if(e.who==='rider'){ b.position.set(0,by,0) } obj.add(b);
    P.world.add(obj); return {...e,d,obj,b,on:false} });
}
function tickEggs(t,dt){
  (P.eggs||[]).forEach(e=>{
    const o=e.obj, u=o.userData;
    if(e.who==='dog'){ u.tail.rotation.z=Math.sin(t*(e.on?12:2))*.5; u.head.position.y=.3+(e.on?Math.abs(Math.sin(t*6))*.04:0) }
    if(e.who==='cat'&&u.cat) u.cat.userData.tail.rotation.x=Math.sin(t*3)*.4;
    if(e.who==='pigeons') u.birds.forEach(b=>{ const k=b.userData; if(e.on && t-e.t0>.9){ k.fly=(k.fly||0)+dt; b.position.x+=k.vx*dt; b.position.z+=k.vz*dt; b.position.y=Math.min(9,b.position.y+dt*(1.4+k.ph*.25)); k.wl.rotation.z=Math.sin(t*30+k.ph)*.8; k.wr.rotation.z=-k.wl.rotation.z }
      else { b.position.y=Math.abs(Math.sin(t*3+k.ph))*.02; b.rotation.x=Math.sin(t*4+k.ph)>.7?.5:0 } });   // 地上啄東西
    if(o.isGroup && o.userData.L) animPerson(o,t,false,e.on);
    if(e.b.visible){ const k=Math.min(1,(t-e.t0)*5), s=e.b.userData.base*(k<1?.6+k*.5:1+Math.sin(t*3)*.02); e.b.scale.set(s*e.b.material.map.image.width/e.b.material.map.image.height,s,1); if(e.who==='pigeons') e.b.position.y=1.2+Math.min(2,(t-e.t0))*.8 }
  });
}
function checkEggs(t){
  (P.eggs||[]).forEach(e=>{ if(e.on || e.quiet || P.d<e.d-(e.reach||14)) return; e.on=true; e.t0=t; e.b.visible=true; P.look={x:e.obj.position.x,z:e.obj.position.z,t0:t}; P.onEgg&&P.onEgg(e) });   // 鏡頭轉頭看一下（像 vlog）
}

/* ===== 建立世界 ===== */
function buildWorld(D){
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0xDDEAF1); scene.fog=new THREE.Fog(0xE8EEF0,70,230);
  scene.add(new THREE.HemisphereLight(0xFFFFFF,0xC9B8A8,.5));
  const sun=new THREE.DirectionalLight(0xFFF1E0,1.0); sun.position.set(40,80,30); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:200}); sun.shadow.bias=-.0008;
  scene.add(sun, sun.target); P.sun=sun;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),mat(PAL.ground)); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  D.green.forEach(pts=>{ if(pts.length<3) return; const m=new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)),mat(PAL.grass)); m.rotation.x=-Math.PI/2; m.position.y=.02; m.receiveShadow=true; scene.add(m) });
  D.water.forEach(([w,pts])=>{ const m=new THREE.Mesh(ribbon(pts,w,.03),mat(PAL.water)); m.receiveShadow=true; scene.add(m) });
  D.roads.forEach(([k,w,pts])=>{
    const isFoot=k==='f', m=new THREE.Mesh(ribbon(pts,w,isFoot?.04:.05),mat(isFoot?PAL.walk:(w>=8?PAL.road:PAL.roadMinor))); m.receiveShadow=true; scene.add(m);
    if(w>=8){ scene.add(dashes(pts,.06)); [1,-1].forEach(sd=>{ const c=new THREE.Mesh(ribbon(pts.map((p,i)=>p),w+3.2,.045),mat(PAL.walk)); c.position.y=-.002; c.receiveShadow=true; scene.add(c) }) }
  });
  // 建築
  const bm=windowTex();
  D.bld.forEach(([h,ci,pts])=>{
    if(pts.length<3) return;
    const geo=new THREE.ExtrudeGeometry(shapeOf(pts),{depth:h,bevelEnabled:false});
    const side=new THREE.MeshLambertMaterial({color:PAL.bld[ci%PAL.bld.length],map:bm}), top=mat(PAL.roof[ci%PAL.roof.length]);
    const m=new THREE.Mesh(geo,[top,side]); m.rotation.x=-Math.PI/2; m.castShadow=true; m.receiveShadow=true; scene.add(m);
  });
  D.trees.forEach(([x,z,s])=>scene.add(tree(x,z,s||1)));
  buildDetails(scene,D);
  // 店面
  D.shops.forEach(([x,z,ang,name,kind,hot],i)=>{ const f=storefront(name,kind,hot); f.position.set(x,0,z); f.rotation.y=ang; scene.add(f);
    if(hot||i%2) return;
    for(let k=0;k<2;k++){ const s=parked([0xFF8A3D,0xFFFFFF,0x9A9AA0,0xFFD2B0][(i+k)%4]); const lx=-1.4+k*1.1, lz=3.0;
      s.position.set(x+Math.cos(ang)*lx+Math.sin(ang)*lz,0,z-Math.sin(ang)*lx+Math.cos(ang)*lz); s.rotation.y=ang+Math.PI; scene.add(s) } });
  // 校園地標牌
  (D.labels||[]).forEach(([x,z,ang,txt,sub])=>{ const g=new THREE.Group();
    const b=new THREE.Mesh(new THREE.BoxGeometry(4.4,1.5,.2),mat(PAL.char)); b.position.y=4.6; g.add(b);
    const f=new THREE.Mesh(new THREE.PlaneGeometry(4.2,1.3),new THREE.MeshBasicMaterial({map:textTex(sub?[txt,sub]:[txt])})); f.position.set(0,4.6,.11); g.add(f);
    g.position.set(x,0,z); g.rotation.y=ang; g.traverse(m=>{ if(m.isMesh) m.castShadow=true }); scene.add(g) });
  // 商學院入口（終點：商七）
  if(D.bizwall){ const [x,z,ang]=D.bizwall, g=new THREE.Group();
    const frame=new THREE.Mesh(new THREE.BoxGeometry(6.4,3.6,.5),mat(0xF2EDE8)); frame.position.set(0,1.8,.1); g.add(frame);
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(5.4,3),new THREE.MeshLambertMaterial({color:0xCFDDE5,emissive:0x203040,emissiveIntensity:.15})); gl.position.set(0,1.5,.37); g.add(gl);
    const mid=new THREE.Mesh(new THREE.BoxGeometry(.12,3,.1),mat(PAL.char)); mid.position.set(0,1.5,.4); g.add(mid);
    const can=new THREE.Mesh(new THREE.BoxGeometry(7.6,.3,3),mat(0xFFFFFF)); can.position.set(0,3.8,1.3); can.castShadow=true; g.add(can);
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(5,1.1),new THREE.MeshBasicMaterial({map:textTex(['商學院','商七在這棟'])})); sg.position.set(0,4.6,.4); g.add(sg);
    [-3.4,3.4].forEach(px=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,3.8,10),mat(0xFFFFFF)); c.position.set(px,1.9,2.6); c.castShadow=true; g.add(c) });
    g.position.set(x,0,z); g.rotation.y=ang; scene.add(g) }
  // 斑馬線（路口兩側各一條）
  const zm=mat(0xFFFFFF);
  (D.sigc||[]).forEach(([x,z,ang,w])=>{ if(ang==null) return;
    [0].forEach(off=>{ const n=Math.floor(w/0.9);
      for(let k=0;k<n;k++){ const across=-w/2+.45+k*.9, st=new THREE.Mesh(new THREE.PlaneGeometry(.5,3),zm); st.rotation.x=-Math.PI/2; st.rotation.z=ang;
        st.position.set(x+Math.sin(ang)*off+Math.cos(ang)*across,.07,z+Math.cos(ang)*off-Math.sin(ang)*across); st.receiveShadow=true; scene.add(st) } }) });
  // 紅綠燈
  P.signals=D.sig.map(([x,z,ang,ci])=>{ const s=signal(x,z,ang); s.userData.ci=ci; scene.add(s); return s });
  // 機車：沿大路來回
  P.scoots=[]; const big=D.roads.filter(r=>r[1]>=8);
  for(let i=0;i<10 && big.length;i++){ const r=big[i%big.length], s=scooter([0xFF8A3D,0xFFFFFF,0xFFD2B0,0x9A9AA0][i%4]); scene.add(s);
    P.scoots.push({s,pts:r[2],len:plen(r[2]),d:Math.random()*plen(r[2]),v:(6+Math.random()*4)*(i%2?1:-1),off:i%2?1.6:-1.6}) }
  // 路人：沿人行道走
  P.walkers=[]; const foot=D.roads.filter(r=>(r[0]==='f'||r[1]<8) && !r[2].some((p,i)=>i && D.bld.some(B=>inPoly((p[0]+r[2][i-1][0])/2,(p[1]+r[2][i-1][1])/2,B[2])||inPoly(p[0],p[1],B[2]))));   // 會穿過建築的步道不放路人
  for(let i=0;i<22 && foot.length;i++){ const r=foot[(i*7)%foot.length], p=person({shirt:[0xFFFFFF,0xFF9EB8,0x424242,0xFFD2B0,0xFF8A3D][i%5],skin:[0xF6D2B8,0xE8B48F,0xC08A60][i%3],hair:[0x242424,0x5A4A40,0x242424][i%3],bag:i%3?null:0xFF8A3D}); scene.add(p);
    P.walkers.push({p,pts:r[2],len:plen(r[2]),d:Math.random()*plen(r[2]),v:(1+Math.random()*.4)*(i%2?1:-1),off:(i%2?.6:-.6)}) }
  return scene;
}
function sigOnRoute(route){ // 路線經過的路口：在路線上第幾公尺（停在斑馬線前）
  const out=[]; (D3().sigc||[]).forEach(([cx,cz,,w],ci)=>{ let best=null, acc=0;
    for(let i=1;i<route.length;i++){ const a=route[i-1], b=route[i], dx=b[0]-a[0], dz=b[1]-a[1], L2=dx*dx+dz*dz||1, L=Math.sqrt(L2);
      const f=Math.max(0,Math.min(1,((cx-a[0])*dx+(cz-a[1])*dz)/L2)), d=Math.hypot(a[0]+dx*f-cx,a[1]+dz*f-cz);
      if(!best||d<best.d) best={d,s:acc+f*L}; acc+=L }
    if(best&&best.d<9) out.push({ci,s:Math.max(0,best.s-(w||8)/2-1.8)}) });
  return out;
}
function plen(pts){ let s=0; for(let i=1;i<pts.length;i++) s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); return s }
function along(pts,d){ // 回傳 [x,z,方向角]
  let i=1; for(;i<pts.length;i++){ const L=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); if(d<=L||i===pts.length-1){ const f=L?Math.min(1,Math.max(0,d/L)):0; return [lerp(pts[i-1][0],pts[i][0],f),lerp(pts[i-1][1],pts[i][1],f),Math.atan2(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])] } d-=L }
  const n=pts.length-1; return [pts[n][0],pts[n][1],0];
}

/* ===== 店內：喜記櫃台（原創佈置） ===== */
function buildShop(names){
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0xFFF4EA);
  scene.add(new THREE.HemisphereLight(0xFFFFFF,0xE9D8C8,.8));
  const d=new THREE.DirectionalLight(0xFFF2E0,.55); d.position.set(3,8,6); d.castShadow=true; d.shadow.mapSize.set(1024,1024); scene.add(d);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,20),mat(0xE9E4DF)); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  // 地磚線
  for(let i=-7;i<=7;i++){ const l=new THREE.Mesh(new THREE.PlaneGeometry(.04,20),mat(0xD6CEC6)); l.rotation.x=-Math.PI/2; l.position.set(i,.005,0); scene.add(l) }
  const wall=(w,h,x,y,z,ry,c=0xFFFFFF)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(c)); m.position.set(x,y,z); m.rotation.y=ry; m.receiveShadow=true; scene.add(m) };
  wall(14,4.5,0,2.25,-6,0); wall(20,4.5,-7,2.25,0,Math.PI/2,0xFFF4EA); wall(20,4.5,7,2.25,0,-Math.PI/2,0xFFF4EA);
  // 白色磁磚牆面
  for(let y=0;y<3;y++) for(let x=-6;x<=6;x++){ const t=new THREE.Mesh(new THREE.PlaneGeometry(.96,.96),mat(0xF7F7F7)); t.position.set(x,.6+y,-5.98); scene.add(t) }
  // 菜單看板
  const menu=new THREE.Mesh(new THREE.PlaneGeometry(8,1.6),new THREE.MeshBasicMaterial({map:textTex(['喜記','燒臘便當・叉燒・燒肉・油雞'],{w:1024,h:200,size:110})})); menu.position.set(0,3.75,-5.95); scene.add(menu);
  // 櫃台＋玻璃櫥窗
  const counter=new THREE.Mesh(new THREE.BoxGeometry(9,1.05,1.2),mat(0xFFFFFF)); counter.position.set(0,.52,-2.6); counter.castShadow=counter.receiveShadow=true; scene.add(counter);
  const band=new THREE.Mesh(new THREE.BoxGeometry(9.02,.18,1.22),mat(PAL.main)); band.position.set(0,.85,-2.6); scene.add(band);
  const top=new THREE.Mesh(new THREE.BoxGeometry(9.2,.08,1.4),mat(0x424242)); top.position.set(0,1.08,-2.6); scene.add(top);
  const glass=new THREE.Mesh(new THREE.BoxGeometry(6,.9,1),new THREE.MeshLambertMaterial({color:0xE6F0F4,transparent:true,opacity:.35})); glass.position.set(-1.2,1.55,-2.75); scene.add(glass);
  // 掛著的燒臘
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,6,6),mat(0x9A9AA0)); rod.rotation.z=Math.PI/2; rod.position.set(-1.2,2.7,-3.6); scene.add(rod);
  for(let i=0;i<7;i++){ const x=-3.9+i*.9;
    const hook=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.3,4),mat(0x9A9AA0)); hook.position.set(x,2.6,-3.6); scene.add(hook);
    const m=new THREE.Mesh(i%3===2?new THREE.SphereGeometry(.28,12,10):new THREE.CapsuleGeometry(.2,.5,4,10),mat(i%3===0?0xE86F1F:i%3===1?0xFF8A3D:0xFFC28F)); m.position.set(x,2.1,-3.6); m.castShadow=true; scene.add(m) }
  // 砧板＋師傅
  const board=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.12,20),mat(0xE8D9C6)); board.position.set(2.6,1.18,-2.7); scene.add(board);
  const chef=person({shirt:0xFFFFFF,hair:0x242424}); chef.position.set(2.4,0,-4.2); scene.add(chef); P.chef=chef;
  const hat=new THREE.Mesh(new THREE.CylinderGeometry(.26,.3,.35,14),mat(0xFFFFFF)); hat.position.set(2.4,2.02,-4.2); scene.add(hat);
  // 店內細節：收銀機、電鍋、掛鐘、吊扇、價目小卡、內用桌椅
  const reg=new THREE.Group(); const rb=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.4),mat(0x424242)); rb.position.y=.09; reg.add(rb);
  const rs=new THREE.Mesh(new THREE.BoxGeometry(.36,.24,.04),mat(0x2A2A2A)); rs.position.set(0,.32,-.1); rs.rotation.x=-.3; reg.add(rs);
  const rsc=new THREE.Mesh(new THREE.PlaneGeometry(.3,.18),new THREE.MeshBasicMaterial({color:0x9FE0C0})); rsc.position.set(0,.325,-.077); rsc.rotation.x=-.3; reg.add(rsc);
  reg.position.set(3.7,1.12,-2.55); reg.rotation.y=-.4; scene.add(reg);
  const cooker=new THREE.Group(); const cb=new THREE.Mesh(new THREE.CylinderGeometry(.32,.3,.42,20),mat(0xE9E4DC)); cb.position.y=.21; cooker.add(cb);
  const cl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.32,.1,20),mat(0xF4F1EC)); cl.position.y=.47; cooker.add(cl); const ck=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),mat(0x424242)); ck.position.y=.54; cooker.add(ck);
  cooker.position.set(1.4,1.12,-2.8); scene.add(cooker); P.cookerLid=cl;
  // 電鍋冒的蒸氣
  P.steam=[0,1,2].map(i=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.5})); m.userData.o=i/3; m.position.set(1.4,1.7,-2.8); scene.add(m); return m });
  const clock=new THREE.Mesh(new THREE.CircleGeometry(.38,28),new THREE.MeshBasicMaterial({map:canvasTex(128,128,(g)=>{ g.fillStyle='#FFFFFF'; g.beginPath(); g.arc(64,64,62,0,7); g.fill(); g.strokeStyle='#242424'; g.lineWidth=6; g.beginPath(); g.arc(64,64,58,0,7); g.stroke();
    for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; g.fillStyle='#242424'; g.fillRect(64+Math.sin(a)*48-2,64-Math.cos(a)*48-2,4,4) }
    const hand=(a,l,w)=>{ g.lineWidth=w; g.beginPath(); g.moveTo(64,64); g.lineTo(64+Math.sin(a)*l,64-Math.cos(a)*l); g.stroke() };
    hand((11+28/60)/12*Math.PI*2,30,7); hand(28/60*Math.PI*2,44,4) })}));   // 11:28，跟到店時間一致
  clock.position.set(-5.2,3.8,-5.9); scene.add(clock);
  const fan=new THREE.Group(); const fh=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.16,12),mat(0xFFFFFF)); fan.add(fh);
  for(let i=0;i<3;i++){ const b=new THREE.Mesh(new THREE.BoxGeometry(1.1,.02,.18),mat(0xF2EDE8)); b.position.x=.6; const arm=new THREE.Group(); arm.add(b); arm.rotation.y=i*Math.PI*2/3; fan.add(arm) }
  const rodf=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.5,6),mat(0xFFFFFF)); rodf.position.y=.3; fan.add(rodf);
  fan.position.set(0,4.1,1); scene.add(fan); P.fan=fan;
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(14,20),mat(0xFFFFFF)); ceil.rotation.x=Math.PI/2; ceil.position.y=4.5; scene.add(ceil);
  const tube=new THREE.Mesh(new THREE.BoxGeometry(1.4,.06,.12),new THREE.MeshBasicMaterial({color:0xFFFFFF})); [[-3,-1],[3,-1],[-3,4],[3,4]].forEach(([x,z])=>{ const t=tube.clone(); t.position.set(x,4.45,z); scene.add(t) });
  // 左側內用區
  for(let k=0;k<2;k++){ const tz=1+k*2.6, tb=new THREE.Mesh(new THREE.BoxGeometry(1.2,.05,.8),mat(0xFFFFFF)); tb.position.set(-5.6,.76,tz); tb.castShadow=true; scene.add(tb);
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.74,6),mat(0x9A9AA0)); leg.position.set(-5.6,.38,tz); scene.add(leg);
    [-.6,.6].forEach(o=>{ const st=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.05,12),mat(PAL.main)); st.position.set(-5.6+o*1.4,.46,tz); scene.add(st);
      const sl=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.44,6),mat(0x9A9AA0)); sl.position.set(-5.6+o*1.4,.22,tz); scene.add(sl) });
    const cup=new THREE.Mesh(new THREE.CylinderGeometry(.06,.05,.14,10),mat(0xFFD2B0)); cup.position.set(-5.4,.86,tz); scene.add(cup) }
  const diner=person({shirt:0xFFD2B0,hair:0x5A4A40}); diner.position.set(-6.44,-.3,1); diner.rotation.y=Math.PI/2; diner.userData.L.rotation.x=diner.userData.R.rotation.x=-1.4; scene.add(diner);
  // 原創吉祥物：叉燒仔立牌
  const mascot=new THREE.Group(); const mb=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),mat(0xFF8A3D)); mb.scale.y=.85; mascot.add(mb);
  [-.15,.15].forEach(x=>{ const e=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),mat(0x242424)); e.position.set(x,.08,.4); mascot.add(e) });
  mascot.position.set(4,1.6,-2.4); scene.add(mascot); P.shopMascot=mascot;
  // 便當（取餐時出現）
  const boxes=new THREE.Group();
  names.forEach((n,i)=>{ const b=new THREE.Mesh(new THREE.BoxGeometry(.7,.28,.5),[mat(0xFFFFFF),mat(0xFFFFFF),new THREE.MeshLambertMaterial({map:textTex([n],{w:256,h:128,bg:'#FFFFFF',fg:'#242424',size:52})}),mat(0xFFFFFF),mat(0xFFFFFF),mat(0xFFFFFF)]);
    b.position.set(-.8+(i%2)*.8,1.26+Math.floor(i/2)*.3,-2.3); b.castShadow=true; boxes.add(b);
    const s=new THREE.Mesh(new THREE.BoxGeometry(.72,.06,.52),mat(PAL.main)); s.position.copy(b.position); s.position.y+=.02; boxes.add(s) });
  boxes.visible=false; scene.add(boxes); P.shopBoxes=boxes;
  // 排隊的人（背對鏡頭）
  P.queue=[0,1,2,3].map(i=>{ const p=person({shirt:[0x424242,0xFFFFFF,0xFF9EB8,0xFFD2B0][i],hair:[0x242424,0x5A4A40,0x242424,0x3A3A3A][i],skin:[0xF6D2B8,0xE8B48F,0xF6D2B8,0xC08A60][i],bag:i===1?0xFF8A3D:null}); p.rotation.y=Math.PI; p.position.set(i%2?.25:-.2,0,-1.5+i*1.1); scene.add(p); return p });
  // 門口光
  const door=new THREE.Mesh(new THREE.PlaneGeometry(4,3.2),new THREE.MeshBasicMaterial({color:0xFFFBF2})); door.position.set(0,1.6,9.9); door.rotation.y=Math.PI; scene.add(door);
  return scene;
}

/* ===== 對外介面 ===== */
window.POV3D = {
  ok(){ return !!window.THREE && !!window.WORLD3D },
  mount(el){
    if(!this.ok()) return false;
    const D=window.WORLD3D;
    if(!P.renderer){
      P.renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      P.renderer.setPixelRatio(Math.min(2,devicePixelRatio||1)); P.renderer.shadowMap.enabled=true; P.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
      if('outputColorSpace' in P.renderer) P.renderer.outputColorSpace='srgb'; else P.renderer.outputEncoding=THREE.sRGBEncoding;
      P.world=buildWorld(D); P.cam=new THREE.PerspectiveCamera(62,1,.1,400); P.clock=new THREE.Clock(); P.yawOff=0; P.pitch=-.04;
      P.npcDrop=[0,1,2,3].map(i=>{ const p=person({shirt:[0xFF9EB8,0xFFFFFF,0xFF8A3D,0x424242][i],skin:[0xF6D2B8,0xE8B48F,0xC08A60,0xF6D2B8][i],hair:[0x242424,0x242424,0x5A4A40,0x242424][i]}); p.visible=false; P.world.add(p); return p });
      P.loop=()=>{ P.raf=requestAnimationFrame(P.loop); tick() };
    }
    const c=P.renderer.domElement; c.className='scene3d'; el.prepend(c); P.el=el; this.resize(); drag(c);
    if(!P.raf) P.loop();
    return true;
  },
  resize(){ if(!P.el) return; const w=P.el.clientWidth, h=P.el.clientHeight; P.renderer.setSize(w,h,false); P.cam.aspect=w/h; P.cam.updateProjectionMatrix() },
  stop(){ if(P.raf){ cancelAnimationFrame(P.raf); P.raf=0 } },
  /* 模式：street（走路）、stand（站在某處看某方向）、shop（店內） */
  street(route,{onProgress,onDone,speed=1,faceAt=null,eggs=null,onEgg=null}){ P.onEgg=onEgg; spawnEggs(route,eggs); P.faceAt=faceAt; P.mode='street'; P.scene=P.world; P.route=route; P.rlen=plen(route); P.d=0; P.walkSpeed=1.35*5*speed; P.onProgress=onProgress; P.onDone=onDone; P.wait=0; P.yawOff=0; P.heading=null; P.passedSig=new Set(); P.armed=new Set(); P.sigOff=P.sigOff||{}; P.fast=false; P.stopped=false; P.sigOnRoute=sigOnRoute(route); },
  hot(){ const h=(window.WORLD3D.shops||[]).find(s=>s[5]); return h?[h[0],h[1]]:null },
  stand(x,z,ang,{drop=false,says=null}={}){ clearEggs(); P.mode='stand'; P.dropT0=P.clock.elapsedTime; P.scene=P.world; P.pos=[x,z]; P.heading=ang; P.yawOff=0;
    P.npcDrop.forEach((p,i)=>{ p.visible=drop; if(drop){ const s=(i-1.5)*1.1; p.position.set(x+Math.sin(ang)*4.2+Math.cos(ang)*s,0,z+Math.cos(ang)*4.2-Math.sin(ang)*s); p.rotation.y=ang+Math.PI }
      if(p.userData.bub){ p.remove(p.userData.bub); p.userData.bub=null }
      if(drop&&says&&says[i]){ const b=bubble(says[i],{h:.42}); b.position.set(0,2.25+(i%2)*.45,0); b.visible=false; p.add(b); p.userData.bub=b; b.userData.delay=.6+i*.7 } }) },
  shopSay(text){ if(!P.shopScene||!P.chef) return; if(P.chefBub) P.chef.remove(P.chefBub); P.chefBub=text?bubble(text,{h:.95}):null; if(P.chefBub){ P.chefBub.position.set(-1.3,3.2,0); P.chef.add(P.chefBub); P.chefBub.userData.t0=P.clock.elapsedTime } },
  shop(names,q){ clearEggs(); if(!P.shopScene || P.shopNames!==names.join()){ P.shopScene=buildShop(names); P.shopNames=names.join() } P.mode='shop'; P.scene=P.shopScene; P.q=q; P.yawOff=0; if(P.shopZ==null||P.mode!=='shop') P.shopZ=Math.max(-1,q*1.1-1)+1.5; P.mode='shop'; P.boxes=false; },
  queue(q){ P.q=q },
  showBoxes(v){ if(P.shopBoxes) P.shopBoxes.visible=v; P.boxes=v },
  fast(){ P.fast=true },
  snap(){ try{ P.renderer.render(P.scene,P.cam); return P.renderer.domElement.toDataURL('image/jpeg',.85) }catch(e){ return '' } },
  peek(route,d){ // 除錯：直接看路線上第 d 公尺的畫面
    const p=along(route,d), look=along(route,Math.min(plen(route),d+7)), Y=Math.atan2(look[0]-p[0],look[1]-p[1]);
    P.cam.position.set(p[0],1.62,p[1]); P.cam.lookAt(p[0]+Math.sin(Y)*10,1.62-.4,p[1]+Math.cos(Y)*10);
    if(P.sun){ P.sun.position.set(p[0]+40,80,p[1]+30); P.sun.target.position.set(p[0],0,p[1]) }
    P.renderer.render(P.world,P.cam); return P.renderer.domElement.toDataURL('image/jpeg',.8) },
  state(){ return {stopped:P.stopped,mode:P.mode,d:P.d,rlen:P.rlen,wait:P.wait,pos:P.cam&&[+P.cam.position.x.toFixed(1),+P.cam.position.z.toFixed(1)]} },
};
function drag(c){
  if(c.dataset.drag) return; c.dataset.drag=1; let st=null;
  c.addEventListener('pointerdown',e=>{ st=[e.clientX,e.clientY,P.yawOff,P.pitch]; c.setPointerCapture(e.pointerId) });
  c.addEventListener('pointermove',e=>{ if(!st) return; P.yawOff=st[2]+(e.clientX-st[0])*.006; P.pitch=Math.max(-.6,Math.min(.4,st[3]+(e.clientY-st[1])*.004)) });
  const up=()=>{ st=null }; c.addEventListener('pointerup',up); c.addEventListener('pointercancel',up);
}
const D3=()=>window.WORLD3D||{};
function sigCar(ci,t){ const off=P.sigOff&&P.sigOff[ci]!=null?P.sigOff[ci]:ci*3.7; const c=(t+off)%14; return c<6?'g':c<8?'y':'r' }  // 車道燈：綠 6 秒、黃 2 秒、紅 6 秒（紅燈時行人綠燈）
function sigState(s,t){ return sigCar(s.userData.ci,t) }
function tick(){
  const dt=Math.min(.05,P.clock.getDelta()), t=P.clock.elapsedTime, cam=P.cam;
  if(!P.scene) return;
  // NPC
  if(P.scene===P.world){
    P.scoots.forEach(o=>{ o.d=(o.d+o.v*dt+o.len)%o.len; const [x,z,a]=along(o.pts,o.d); const dir=o.v>0?a:a+Math.PI; o.s.position.set(x+Math.cos(dir)*o.off,0,z-Math.sin(dir)*o.off); o.s.rotation.y=dir; o.s.visible=Math.hypot(o.s.position.x-cam.position.x,o.s.position.z-cam.position.z)>2.2 });
    P.walkers.forEach(o=>{ o.d=(o.d+o.v*dt+o.len)%o.len; const [x,z,a]=along(o.pts,o.d); const dir=o.v>0?a:a+Math.PI; o.p.position.set(x+Math.cos(dir)*o.off,0,z-Math.sin(dir)*o.off); o.p.rotation.y=dir; o.p.visible=Math.hypot(o.p.position.x-cam.position.x,o.p.position.z-cam.position.z)>1.6; animPerson(o.p,t,true) });   // 太靠近鏡頭就先不畫，避免穿過身體
    P.signals.forEach(s=>setSignal(s,sigState(s,t)));
    P.npcDrop.forEach(p=>{ if(!p.visible) return; animPerson(p,t,false,true); const b=p.userData.bub; if(b){ const k=t-P.dropT0-b.userData.delay; b.visible=k>0; const sc=b.userData.base*(k<.2?.6+Math.max(0,k)*2:1); b.scale.set(sc*b.material.map.image.width/b.material.map.image.height,sc,1) } });
    tickEggs(t,dt);
  }
  let x,z,yaw,bob=0;
  if(P.mode==='street'){
    // 走到路口：行人號誌是紅燈（車道綠／黃燈）就停下來等
    let stop=false;
    (P.sigOnRoute||[]).forEach(({ci,s:sc})=>{
      if(P.passedSig.has(ci)) return;
      const ahead=sc-P.d;
      if(ahead<0.3){ P.passedSig.add(ci); return }
      if(ahead<14 && !P.armed.has(ci)){ P.armed.add(ci); P.sigOff[ci]=((3.2-t)%14+14)%14 }   // 剛好遇到綠燈快結束
      if(ahead<0.8 && !P.fast && sigCar(ci,t)!=='r'){ stop=true; const off=P.sigOff[ci]!=null?P.sigOff[ci]:ci*3.7; P.stopRemain=8-((t+off)%14) }
    });
    P.stopped=stop;
    if(stop){ P.wait+=dt } else { P.d=Math.min(P.rlen,P.d+P.walkSpeed*(P.fast?14:1)*dt) }
    const p=along(P.route,P.d), look=along(P.route,Math.min(P.rlen,P.d+7));
    x=p[0]; z=p[1]; let want=Math.atan2(look[0]-x,look[1]-z);
    if(P.faceAt && P.rlen-P.d<7){ const f=Math.atan2(P.faceAt[0]-x,P.faceAt[1]-z); let dd=f-want; while(dd>Math.PI) dd-=2*Math.PI; while(dd<-Math.PI) dd+=2*Math.PI; want+=dd*Math.min(1,(7-(P.rlen-P.d))/5) }
    if(P.heading==null) P.heading=want; let df=want-P.heading; while(df>Math.PI) df-=2*Math.PI; while(df<-Math.PI) df+=2*Math.PI; P.heading+=df*Math.min(1,dt*3);
    yaw=P.heading; bob=stop?0:Math.sin(t*9)*.045;
    if(P.look){ const k=(t-P.look.t0)/2.2; if(k>=1) P.look=null; else { let dl=Math.atan2(P.look.x-x,P.look.z-z)-yaw; while(dl>Math.PI) dl-=2*Math.PI; while(dl<-Math.PI) dl+=2*Math.PI; yaw+=Math.max(-1.1,Math.min(1.1,dl))*Math.sin(Math.min(1,k*1.6)*Math.PI)*(k<.62?1:Math.max(0,1-(k-.62)/.38)) } }
    checkEggs(t); P.onProgress&&P.onProgress(P.d/P.rlen, P.d, stop, df, stop?Math.max(0,P.stopRemain||0):0);
    if(P.d>=P.rlen && P.onDone){ const f=P.onDone; P.onDone=null; setTimeout(f,350) }
  } else if(P.mode==='stand'){
    x=P.pos[0]; z=P.pos[1]; yaw=P.heading;
  } else if(P.mode==='shop'){
    const target=Math.max(0.3,P.q*1.1-1.0)+(P.boxes?.1:0); P.shopZ=lerp(P.shopZ,target,Math.min(1,dt*3)); x=0; z=P.shopZ; yaw=Math.PI;
    bob=Math.abs(P.shopZ-target)>.05?Math.sin(t*9)*.04:0;
    const gone=4-P.q;   // 最前面的人先取餐離開
    P.queue.forEach((p,i)=>{ if(i<gone){ p.rotation.y=-Math.PI/2; p.position.x=lerp(p.position.x,8,dt*1.2); p.visible=p.position.x<7.5; animPerson(p,t,true) }
      else { p.visible=true; p.rotation.y=Math.PI; p.position.x=lerp(p.position.x,i%2?.25:-.2,dt*3); p.position.z=lerp(p.position.z,-1.5+(i-gone)*1.1,dt*2.5); animPerson(p,t,Math.abs(p.position.z-(-1.5+(i-gone)*1.1))>.05) } });
    // 排在最前面的人取餐後離開：前面 q 個人依序排在 -1.5 起
    if(P.shopMascot) P.shopMascot.position.y=1.6+Math.abs(Math.sin(t*3))*.08;
    if(P.fan) P.fan.rotation.y+=dt*5;
    if(P.chefBub){ const k=Math.min(1,(t-P.chefBub.userData.t0)*5), sc=P.chefBub.userData.base*(.6+k*.4); P.chefBub.scale.set(sc*P.chefBub.material.map.image.width/P.chefBub.material.map.image.height,sc,1); P.chef.position.y=k<1?Math.sin(k*Math.PI)*.12:0 }
    (P.steam||[]).forEach(m=>{ const k=(t*.5+m.userData.o)%1; m.position.set(1.4+Math.sin(t*2+m.userData.o*6)*.06,1.68+k*.9,-2.8); m.scale.setScalar(.6+k*1.6); m.material.opacity=.45*(1-k) });
  }
  cam.position.set(x,1.62+bob,z);
  const nearEnd=P.mode==='street'&&P.faceAt&&P.rlen-P.d<4; const Y=yaw+P.yawOff, pitch=P.mode==='shop'&&P.boxes?-.22:nearEnd?lerp(P.pitch,.12,(4-(P.rlen-P.d))/4):P.pitch;
  cam.lookAt(x+Math.sin(Y)*10*Math.cos(pitch), 1.62+Math.sin(pitch)*10, z+Math.cos(Y)*10*Math.cos(pitch));
  if(P.sun && P.scene===P.world){ P.sun.position.set(x+40,80,z+30); P.sun.target.position.set(x,0,z) }
  P.renderer.render(P.scene,cam);
}
})();
