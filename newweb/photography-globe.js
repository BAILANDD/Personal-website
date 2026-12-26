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
 const {land,prints}=window.photoOrbit;
 const arrival=location.hash==='#portal';
 const rad=Math.PI/180;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 let basis=[[1,0,0],[0,1,0],[0,0,1]];
 function rotate(x,y,z,angle){
  const axis=[x,y,z],c=Math.cos(angle),s=Math.sin(angle);
  const turn=v=>{const t=cross(axis,v),d=dot(axis,v)*(1-c);return v.map((n,i)=>n*c+t[i]*s+axis[i]*d);};
  basis=basis.map(turn);
 }
 if(arrival){rotate(0,1,0,-.22);rotate(1,0,0,.82);}
 else {rotate(1,0,0,.24);rotate(0,1,0,.65);}
 const toView=v=>basis[0].map((_,i)=>basis[0][i]*v[0]+basis[1][i]*v[1]+basis[2][i]*v[2]);
 const locationVector=({lat,lon})=>[Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad),Math.cos(lat*rad)*Math.cos(lon*rad)];
 const pointers=new Map();
 // The return transition starts at the current zoom and orbital positions.
 const departure={speed:0};
 const orbitRoll=-.21;
 let orbitOffset=0,orbitTime=0;
 let active=-1,since=0,target=null,films=[],w,h,cx,cy,baseRadius,zoom=1;
 function orbitSize(){
  const radius=baseRadius*zoom;
  return {a:Math.min(w*.365,radius*1.462),b:radius*.673};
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
  cx=w*(compact ? .54 : .535);cy=h*.5;
  baseRadius=Math.min(w*(compact ? .36 : .31),h*.47);
  map.width=Math.round(w*d);map.height=Math.round(h*d);m.setTransform(d,0,0,d,0,0);
 }
 new ResizeObserver(resize).observe(stage);resize();
 function select(i){
  if(arrival && active===i)i=locations.length;
  const overview=i===locations.length;
  const photos=overview?prints.map(([key])=>locations.flatMap(l=>l.photos).find(photo=>photo[0]===key)):locations[i].photos;
  active=i; since=performance.now();target=overview?null:locationVector(locations[i]);
  orbitOffset=orbitTime=0;
  films.forEach(f=>f.remove());
  films=photos.map((p,n)=>{
   const b=document.createElement('button');b.className='film';b.hidden=true;
   const im=document.createElement('img');im.src='assets/photography/'+p[0]+'.webp';im.alt='';im.draggable=false;
   b.setAttribute('aria-label', '查看照片：'+p[1]);
   b.title='滚轮旋转照片环带，点击查看';
   if(overview){
    const [,fraction,x,y,slot]=prints[n];
    b.dataset.slot=slot;
    im.style.transformOrigin=(100*x)+'% '+(100*y)+'%';
    im.style.transform='scale('+1/fraction+')';
   }
   b.append(im);
   b.onclick=()=>open(p,b);
   stage.append(b);return b;
  });
  pins.forEach((pin,index)=>pin.setAttribute('aria-pressed',String(index===i)));
  $('#status').textContent=(overview?'全部照片':locations[i].name)+' / '+films.length+' 张影像 · 在环带上滚动旋转，点击照片查看';
 }
 if(arrival)select(locations.length);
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
  if(e.altKey){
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
 stage.orbitState=()=>({cx,cy,radius:baseRadius*zoom,films,departure});
 function draw(now){
  const dt=Math.min(40,now-(last||now));last=now;
  if(departure.speed)rotate(...basis[1],-dt*departure.speed);
  else if(target){
   const [x,y,z]=toView(target),length=Math.hypot(x,y),distance=Math.atan2(length,z);
   if(distance<.006)target=null;
   else rotate(length>1e-7?y/length:1,length>1e-7?-x/length:0,0,
    distance*(reduced.matches?1:Math.min(1,dt*.008)));
  }else if(!pointers.size&&!reduced.matches&&!$('#viewer').open)rotate(...basis[1],-dt*.00015);
  const r=baseRadius*zoom;
  m.clearRect(0,0,w,h);
  function orbitLine(start){
   if(departure.speed)return;
   const {a,b}=orbitSize();
   m.beginPath();m.ellipse(cx,cy,a,b,orbitRoll,start,start+Math.PI);
   m.strokeStyle='#9078bfba';m.lineWidth=1.5;m.stroke();
  }
  if(active>=0)orbitLine(Math.PI);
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
   orbitLine(0);
   const time=Math.max(0,(now-since)/1000);
   if(!reduced.matches&&!$('#viewer').open&&window.portalClock==null)orbitTime+=dt/1000;
   films.forEach((f,i)=>{
    const overview=active===locations.length;
    const clock=window.portalClock??(4.36+orbitTime);
    const t=overview?orbitOffset+Number(f.dataset.slot)*Math.PI/4+1.22+.28*(clock-3.6):orbitOffset+(reduced.matches?.43+i*1.64:Math.PI*1.45+i*1.57+2.7*(1-Math.exp(-orbitTime*1.1))+.19*orbitTime);
    const z=Math.sin(t),[x,y]=project(t),s=overview?(145+36*z)/193:.72+z*.23;
    f.orbitAngle=t;
    f.hidden=false;f.style.left=x+'px';f.style.top=y+'px';f.style.zIndex=z>=0?4:1;
    if(overview){
     f.style.width=Math.min(193*r/318,w*.17)+'px';
     const covered=z<0 && Math.hypot(x-cx,y-cy)<r;
     f.style.pointerEvents=covered?'none':'';
     f.tabIndex=covered?-1:0;
    }
    f.style.transform='scale('+s+') rotate('+(overview?-6+5*Math.sin(t+.4):-9+z*5)+'deg)';f.style.opacity=reduced.matches?1:Math.min(1,time*2.2);
   });
  }
  requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
})();
