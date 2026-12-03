(() => {
 const $=s=>document.querySelector(s), stage=$('#stage'), map=$('#map');
 const m=map.getContext('2d'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const picture=$('.picture'), range=$('#scan');
 const scanModes=Array.from(document.querySelectorAll('[data-scan-value]'));
 const scanMode=value=>value===0?'ascii':value===100?'photo':'split';
 const locations=[
  {name:'奥林匹克国家森林',lat:48,lon:-124,photos:[['alpine','Alpine Mist','雾中的山峰与森林','uCcCAf6hGQU','1200/650']]},
  {name:'欧洲山地',lat:47,lon:11,photos:[['morzine','Morzine · 法国','山林间的雾气','lVDnLUACI18','760/490'],['morning','First Light · 波兰','晨霞与云海','a47qPRbHx7g','760/490']]}
 ];
 // Simplified outlines for the globe's small character grid (longitude, latitude).
 const outlines=[
 [[-168,65],[-140,70],[-125,72],[-96,78],[-75,68],[-58,52],[-77,44],[-81,26],[-96,18],[-83,8],[-105,21],[-125,48],[-145,59],[-165,56]],
 [[-82,12],[-63,12],[-50,2],[-35,-6],[-45,-24],[-58,-40],[-68,-55],[-75,-41],[-72,-20],[-81,-4]],
 [[-56,60],[-48,60],[-22,72],[-28,82],[-54,83],[-68,74]],
 [[-11,36],[-9,44],[-2,50],[-11,58],[8,58],[18,70],[38,70],[58,75],[96,76],[129,73],[160,67],[178,61],[154,51],[145,43],[129,34],[121,22],[108,8],[101,5],[97,19],[82,8],[72,25],[57,26],[48,13],[43,26],[31,34],[20,40],[6,44]],
 [[-17,29],[-6,36],[14,36],[31,32],[42,14],[50,11],[41,0],[38,-16],[27,-34],[18,-35],[11,-22],[12,-7],[-2,3],[-11,4],[-18,15]],
 [[112,-22],[122,-15],[133,-12],[143,-13],[154,-26],[150,-38],[136,-36],[122,-33],[113,-34]],
 [[97,4],[109,1],[121,-4],[135,-6],[151,-9],[148,-3],[128,2],[118,8],[110,7]],
 [[46,-13],[50,-16],[48,-26],[43,-24]],[[168,-34],[179,-38],[170,-46],[165,-47]]
 ];
 const pointIn=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [ax,ay]=p[i],[bx,by]=p[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
 }return hit;};
 const land=Array.from({length:181},(_,lat)=>Uint8Array.from({length:361},(_,lon)=>+outlines.some(p=>pointIn(lon-180,lat-90,p))));
 const rad=Math.PI/180;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 let basis=[[1,0,0],[0,1,0],[0,0,1]];
 function rotate(x,y,z,angle){
  const axis=[x,y,z],c=Math.cos(angle),s=Math.sin(angle);
  const turn=v=>{const t=cross(axis,v),d=dot(axis,v)*(1-c);return v.map((n,i)=>n*c+t[i]*s+axis[i]*d);};
  basis=basis.map(turn);
 }
 rotate(1,0,0,.24);rotate(0,1,0,.65);
 const toView=v=>basis[0].map((_,i)=>basis[0][i]*v[0]+basis[1][i]*v[1]+basis[2][i]*v[2]);
 const locationVector=({lat,lon})=>[Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad),Math.cos(lat*rad)*Math.cos(lon*rad)];
 const pointers=new Map();
 const orbitRoll=-.21;
 let orbitOffset=0,orbitTime=0;
 let active=-1,since=0,target=null,films=[],w,h,cx,cy,baseRadius,zoom=1;
 function orbitSize(){
  const radius=baseRadius*zoom;
  return {a:Math.min(w*.41,radius*1.84),b:radius*.48};
 }
 function isOnOrbit(clientX,clientY){
  const bounds=stage.getBoundingClientRect();
  const dx=clientX-bounds.left-cx,dy=clientY-bounds.top-cy;
  const cos=Math.cos(orbitRoll),sin=Math.sin(orbitRoll);
  const x=dx*cos+dy*sin,y=-dx*sin+dy*cos;
  const {a,b}=orbitSize();
  const angle=Math.atan2(y/b,x/a);
  return Math.hypot(x-a*Math.cos(angle),y-b*Math.sin(angle))<16;
 }
 const setZoom=value=>{zoom=Math.max(.65,Math.min(2.6,value));};
 const pins=[];
 for(const [i,loc] of locations.entries()){
  const pin=document.createElement('button');pin.className='pin';pin.textContent='◆ '+loc.name;stage.append(pin);pins.push(pin);
  pin.setAttribute('aria-pressed','false');
  pin.onclick=()=>select(i);
 }
 function resize(){
  const rect=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio,2);w=rect.width;h=rect.height;const compact=matchMedia('(max-width: 720px)').matches;
  const portal=document.documentElement.classList.contains('photo-portal-preview');
  cx=w*(compact ? (portal ? .5 : .54) : .535);cy=h*.5;
  baseRadius=Math.min(w*(compact ? (portal ? .39 : .36) : .31),h*(portal ? .63 : .47));
  map.width=Math.round(w*d);map.height=Math.round(h*d);m.setTransform(d,0,0,d,0,0);
 }
 new ResizeObserver(resize).observe(stage);resize();
 function select(i){
  active=i; since=performance.now();target=locationVector(locations[i]);
  orbitOffset=orbitTime=0;
  films.forEach(f=>f.remove());
  films=locations[i].photos.map(p=>{
   const b=document.createElement('button');b.className='film';b.hidden=true;
   const im=document.createElement('img');im.src='assets/photography/'+p[0]+'.webp';im.alt='';im.draggable=false;
   b.setAttribute('aria-label', '查看照片：'+p[1]);
   b.title='滚轮旋转照片环带，点击查看';
   b.append(im);
   b.onclick=()=>open(p,b);
   stage.append(b);return b;
  });
  pins.forEach((pin,index)=>pin.setAttribute('aria-pressed',String(index===i)));
  $('#status').textContent=locations[i].name+' / '+films.length+' 张影像 · 在环带上滚动旋转，点击照片查看';
 }
 function open(p,trigger){
  $('#ascii').src='assets/photography/'+p[0]+'-ascii.svg';$('#original').src='assets/photography/'+p[0]+'.webp';$('#original').alt=p[2];
  $('#caption').textContent=p[1];$('#credit').href='https://unsplash.com/photos/'+p[3];
  picture.style.setProperty('--ratio',p[4]);scan(63);$('#viewer').showModal();
  $('#viewer').addEventListener('close',()=>trigger.focus(),{once:true});
 }
 function scan(value){
  const percent=Math.round(value), mode=scanMode(percent);
  picture.style.setProperty('--scan',percent+'%');
  picture.dataset.mode=mode;
  range.value=percent;
  scanModes.forEach(button=>button.setAttribute('aria-pressed',
   String(scanMode(Number(button.dataset.scanValue))===mode)));
 }
 function track(event){
  const bounds=picture.getBoundingClientRect();
  scan(Math.max(0,Math.min(100,(event.clientX-bounds.left)/bounds.width*100)));
 }
 picture.addEventListener('pointermove',track);
 picture.addEventListener('pointerdown',track);
 range.addEventListener('input',()=>scan(range.valueAsNumber));
 scanModes.forEach(button=>button.addEventListener('click',()=>scan(Number(button.dataset.scanValue))));
 $('.close').onclick=()=>$('#viewer').close();
 stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||e.button!==0)return;
  target=null;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  stage.setPointerCapture(e.pointerId);
 });
 stage.addEventListener('pointermove',e=>{
  const previous=pointers.get(e.pointerId);if(!previous)return;
  const next=[e.clientX,e.clientY];
  const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];
  if(other){
   const distance=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
   if(distance(previous)>0)setZoom(zoom*distance(next)/distance(previous));
  }else{
   const dx=next[0]-previous[0],dy=next[1]-previous[1],length=Math.hypot(dx,dy);
   if(length)rotate(dy/length,dx/length,0,length*.009);
  }
  pointers.set(e.pointerId,next);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>pointers.delete(e.pointerId));
 stage.addEventListener('wheel',e=>{
  const scale=e.deltaMode===1?.021:e.deltaMode===2?.3:.0015;
  if(active>=0&&(e.target.closest('.film')||(!e.target.closest('button')&&isOnOrbit(e.clientX,e.clientY)))){
   e.preventDefault();
   const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   orbitOffset=(orbitOffset+delta*scale*3)%(2*Math.PI);
   return;
  }
  if(e.altKey || document.documentElement.classList.contains('photo-portal-preview')){
   e.preventDefault();
   setZoom(zoom*Math.exp(-e.deltaY*scale));
  }
 },{passive:false});
 stage.addEventListener('keydown',e=>{
  const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight';
  if(active>=0&&horizontal&&(e.target.closest('.film')||(e.target===stage&&e.shiftKey))){
   orbitOffset+=e.key==='ArrowLeft'?.24:-.24;
   e.preventDefault();
   return;
  }
  if(e.target!==stage)return;
  const turns={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
  if(turns[e.key]){target=null;rotate(...turns[e.key],0,.16);}
  else if(e.key==='+'||e.key==='=')setZoom(zoom*1.12);
  else if(e.key==='-')setZoom(zoom/1.12);
  else if(e.key==='0')setZoom(1);
  else return;
  e.preventDefault();
 });
 const landLetters='.:+xo#%@',ocean='·.:+';
 let last=0;
 function draw(now){
  const dt=Math.min(40,now-(last||now));last=now;
  if(target){
   const [x,y,z]=toView(target),length=Math.hypot(x,y),distance=Math.atan2(length,z);
   if(distance<.006)target=null;
   else rotate(length>1e-7?y/length:1,length>1e-7?-x/length:0,0,
    distance*(reduced.matches?1:Math.min(1,dt*.008)));
  }else if(!pointers.size&&!reduced.matches&&!$('#viewer').open)rotate(...basis[1],-dt*.00015);
  const r=baseRadius*zoom;
  m.clearRect(0,0,w,h);
  m.fillStyle='#175bad';m.beginPath();m.arc(cx,cy,r,0,Math.PI*2);m.fill();
  const cell=Math.max(4,Math.round(r/40));
  m.font=cell*1.34+'px monospace';m.textAlign='center';m.textBaseline='middle';
  const [bx,by,bz]=basis;
  for(let yy=-r+cell/2;yy<r;yy+=cell*1.27)for(let xx=-r+cell/2;xx<r;xx+=cell){
   const x=xx/r,y=-yy/r,d=x*x+y*y;if(d>.988)continue;
   const z=Math.sqrt(1-d);
   const worldY=x*by[0]+y*by[1]+z*by[2];
   const lat=Math.round(Math.asin(Math.max(-1,Math.min(1,worldY)))/rad)+90;
   const lon=Math.round(Math.atan2(x*bx[0]+y*bx[1]+z*bx[2],x*bz[0]+y*bz[1]+z*bz[2])/rad)+180;
   const isLand=land[lat][lon],light=Math.max(0,.3-x*.35+y*.25+z*.45);
   const low=isLand?[88,159,88]:[42,119,205], high=isLand?[246,245,164]:[157,222,250];
   m.fillStyle='rgb('+low.map((v,i)=>Math.round(v+(high[i]-v)*light)).join(',')+')';
   const chars=isLand?landLetters:ocean;
   m.fillText(chars[Math.min(chars.length-1,Math.floor(light*chars.length))],cx+xx,cy+yy);
  }
  pins.forEach((p,i)=>{
   const [x,y,depth]=toView(locationVector(locations[i]));
   p.hidden=depth<.1 || Math.abs(x*r)>w*.48 || Math.abs(y*r)>h*.48;
   p.style.left=cx+x*r+'px';p.style.top=cy-y*r+'px';
  });
  if(active>=0){
   const {a,b}=orbitSize();
   const project=t=>{const x=a*Math.cos(t),y=b*Math.sin(t);return [cx+x*Math.cos(orbitRoll)-y*Math.sin(orbitRoll),cy+x*Math.sin(orbitRoll)+y*Math.cos(orbitRoll)];};
   m.beginPath();m.ellipse(cx,cy,a,b,orbitRoll,0,2*Math.PI);
   m.strokeStyle='#7761ab65';m.stroke();
   const time=Math.max(0,(now-since)/1000);
   if(!reduced.matches&&!$('#viewer').open)orbitTime+=dt/1000;
   films.forEach((f,i)=>{
    const t=orbitOffset+(reduced.matches?.43+i*1.64:Math.PI*1.45+i*1.57+2.7*(1-Math.exp(-orbitTime*1.1))+.19*orbitTime);
    const z=Math.sin(t),[x,y]=project(t),s=.72+z*.23;
    f.hidden=false;f.style.left=x+'px';f.style.top=y+'px';f.style.zIndex=z>=0?4:1;
    f.style.transform='scale('+s+') rotate('+(-9+z*5)+'deg)';f.style.opacity=reduced.matches?1:Math.min(1,time*2.2);
   });
  }
  requestAnimationFrame(draw);
 }
 requestAnimationFrame(now=>{
  draw(now);
  if(window.parent !== window && new URLSearchParams(location.search).get('preview')==='portal'){
   requestAnimationFrame(()=>window.parent.postMessage('photography-ready',location.protocol==='file:'?'*':location.origin));
  }
 });
})();
