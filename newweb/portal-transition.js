(() => {
const desktop=document.querySelector('.desktop')
const arrival=!desktop && location.hash==='#portal'
if(!desktop&&!arrival)return
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas')
canvas.setAttribute('aria-hidden','true')
canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;pointer-events:auto'
let W,H,origin,dest,flight
const {sin,cos,PI}=Math,T=PI*2
const {land,prints:layout}=window.photoOrbit;
const images={};
function load(){
 return Promise.all([...new Set(layout.map(p=>p[0]))].map(key=>{
  const im=images[key]=new Image();
  im.src='assets/photography/'+key+'.webp';
  return im.decode();
 }));
}
const mix=(a,b,v)=>a+(b-a)*v
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*x*(10+x*(6*x-15))}
const hash=n=>{let x=sin(787.33*n+17)*48237;return x-Math.floor(x)}
const particles=Array.from({length:1250},(_,i)=>[hash(i),hash(i+2250),hash(i+4150),hash(i+6200)])
const cells=[]
for(let y=-312;y<318;y+=10)for(let x=-314;x<318;x+=8){
 if(x*x+y*y<316**2)cells.push({x,y,z:Math.sqrt(318**2-x*x-y*y),seed:hash(cells.length+74)})
}
const c=canvas.getContext('2d')
const prints=[]
function prepare(){
 prints.length=0
 for(let i=0;i<layout.length;i++){
  const [key,fraction,ax,ay]=layout[i],im=images[key];
  const w=im.width*fraction,h=im.height*fraction;
  const sx=(im.width-w)*ax,sy=(im.height-h)*ay;
  const paper=document.createElement('canvas'),g=paper.getContext('2d')
  paper.width=600;paper.height=360
  const scale=Math.min((w-12)/600,(h-12)/360)
  g.drawImage(im,sx+w/2-300*scale,sy+h/2-180*scale,600*scale,360*scale,0,0,600,360)
  const sample=document.createElement('canvas'),sc=sample.getContext('2d')
  sample.width=24;sample.height=14;sc.drawImage(paper,0,0,24,14)
  const data=sc.getImageData(0,0,24,14).data
  const text=document.createElement('canvas'),gc=text.getContext('2d')
  text.width=600;text.height=360;gc.fillStyle='#131740';gc.fillRect(0,0,600,360)
  gc.font='bold 25px monospace'
  for(let k=0;k<336;k++){
   const [r,g,b]=data.slice(k*4,k*4+3),ch='.:+*xo#%@'[Math.floor((r+g+b)/86)]
   const color='rgb('+[r+35,g+35,b+35].join(',')+')'
   const x=(k%24+.5)/24,y=(Math.floor(k/24)+.5)/14
   gc.fillStyle=color;gc.fillText(ch,x*600-7,y*360+9)
  }
  prints.push({paper,text})
 }
}
function render(t){
 const e=(a,b)=>smooth((t-a)/(b-a))
 const push=e(0,1.32),turn=e(.46,2.68),m=e(2.69,3.98)
 // Keep the wipe full bleed. Fit the expanding prints to portrait screens before they separate.
 const cover=Math.max(W/1280,H/720)
 const unit=mix(cover,dest.scale,e(2.07,3.8))
 const fit=mix(1,Math.min(1,W/(1320*unit)),e(1.84,2.37))
 const x=mix(origin.x,dest.x,push)-58*sin(PI*turn)*unit,y=mix(origin.y,dest.y,push)-46*sin(T*turn)*unit
 const z=Math.exp(2.96*push),tilt=-.095*sin(PI*push)
 if(desktop){
  desktop.style.transform='translate('+(x-origin.x)+'px,'+(y-origin.y)+'px) rotate('+tilt+'rad) scale('+z+')'
 }
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
 c.clearRect(0,0,W,H)
 c.save();c.translate(x,y);c.scale(unit,unit)
 if(t>1.3){c.fillStyle='#176cd6';c.fillRect(-W/unit,-H/unit,2*W/unit,2*H/unit)}

 const bank=-.21*sin(PI*e(.26,1.93))+.15*sin(PI*e(1.31,3.56))-.026*sin(PI*e(2.68,4.16))
 c.rotate(bank)
 const mask=z*48+Math.max(300,Math.hypot(W,H)/unit)*e(.64,1.27)
 c.beginPath();c.arc(0,0,mask,0,T);c.clip()
 const gate=e(.29,.94)
 const bg=c.createRadialGradient(0,0,1,0,0,Math.min(mask,900))
 bg.addColorStop(0,'#160f55');bg.addColorStop(.34,'#183fa8');bg.addColorStop(.74,'#136fdb');bg.addColorStop(1,'#359ef7')
 c.globalAlpha=gate;c.fillStyle=bg;c.fillRect(-W/unit,-H/unit,2*W/unit,2*H/unit)
 const bright=e(2.69,4.12)
 if(bright){
  const glow=c.createRadialGradient(0,0,0,0,0,1150)
  glow.addColorStop(0,'rgba(225,249,255,'+e(2.77,3.94)+')')
  glow.addColorStop(.57,'rgba(255,255,255,'+bright+')')
  glow.addColorStop(1,'rgba(255,255,255,'+e(2.94,4.24)+')')
  c.fillStyle=glow;c.fillRect(-W/unit,-H/unit,2*W/unit,2*H/unit)
 }
 const speed=e(.27,2.93),travel=1.24*speed+.094*t
 c.globalAlpha=gate*(1-bright)
 for(let i=0;i<410;i++){
  const [a,b,d,h]=particles[i],u=(a+travel*(.45+d*.55))%1,r=12+1200*u**3
  const angle=b*T+.74*speed+.23*u
  if(r>990)continue
  c.save();c.rotate(angle);c.translate(r,0)
  c.globalAlpha=gate*(1-bright)*u*(.66+.34*cos(7*t+i))
  c.fillStyle=i%4?'#fffaf3':'#ffe532'
  if(i%12){
    c.beginPath();c.ellipse(0,0,1+u*u*(3+16*sin(PI*speed)),.5+u*h,0,0,T);c.fill()
  }else{
    c.rotate(-angle+.3*speed);const s=u*u*(11+22*h)
    c.beginPath();c.moveTo(0,-s);for(let k=0;k<4;k++){c.quadraticCurveTo(0,0,s,0);c.rotate(PI/2)}c.fill()
  }
  c.restore()
 }
 // Move the prints down a helix, regroup under cover of the wipe, then expand.
 const joinRadius=e(2.07,3.8)
 const poses=[]
 const rx=mix(465,dest.rx,joinRadius),ry=214,incline=-.21
 const join=e(2.63,4.32)
 const orbit=(a)=>[rx*cos(a)*cos(incline)-ry*sin(a)*sin(incline),rx*cos(a)*sin(incline)+ry*sin(a)*cos(incline)]
 for(let i=0;i<layout.length;i++){
  const slot=layout[i][4]
  const advance=e(.38+.069*i,1.98+.034*i)
  const depth=advance*(1.27-.105*i)
  const scatter=e(1.98+.013*(i%3),2.53+.032*(i%4))
  const drift=e(2.36,3.52),pull=e(2.62+.048*slot,4.01+.046*slot)
  const reset=e(1.78,1.93)
  const theta=slot*PI/4+.19+.18*drift
  const distance=(.88+.15*hash(i+17))*(.14+.86*scatter+.09*drift)
  const angle=theta+(depth-1)*3.24+1.15-.68*i
  const r=800*depth**2
  const axis=theta-.82*(1-scatter)
  let px=mix(r*cos(angle),distance*488*cos(axis)-36,reset)
  let py=mix(.72*r*sin(angle),distance*242*sin(axis),reset)
  let width=mix(30+depth*252,(44+scatter*(128+68*hash(i+64)))*(1+.07*drift),reset)
  let yaw=mix(.95*cos(3*depth+i),.57*sin(2.1*i+3*scatter+1.84*drift),reset)
  let roll=mix(.43*sin(i+depth*3.5),.29*cos(3*i+scatter*2.3+drift*2),reset)
  // Preserve the radial order as each print joins the same rotating ellipse.
  const a=slot*PI/4+.37+.85*join+.28*(t-3.6)
  const [ox,oy]=orbit(a)
  const arc=sin(PI*pull)
  px=mix(px,ox,pull)+arc*32*cos(a-.38)
  py=mix(py,oy,pull)+arc*6*sin(a-.38)
  width=mix(width,145+36*sin(a),pull)
  roll=mix(roll,-.105+.086*sin(a+.4),pull)
  yaw=mix(yaw,.26*cos(a),pull)
  const framing=mix(fit,1,pull)
  px*=framing;py*=framing;width*=framing
  poses.push({behind:sin(a)<0,i,px,py,width,yaw,roll,alpha:e(.46+i*.071,1.01+i*.064),develop:e(.82+.07*i,1.38+.07*i)})
 }
 poses.sort((a,b)=>a.width-b.width)
 const pullFrame=join
 function print(p){
  const {i,px,py,width:w,yaw,roll,alpha,develop}=p
  if(!alpha)return
  const {paper,text}=prints[i],h=w*.6,b=w*(.035-.009*pullFrame)
  c.save();c.translate(px,py);c.rotate(roll);c.transform(cos(yaw),0,sin(yaw)*.19,1,0,0)
  c.globalAlpha=alpha
  c.shadowColor='#10153955';c.shadowBlur=11;c.shadowOffsetY=6
  c.fillStyle='#fff8e5';c.fillRect(-w/2-b,-h/2-b,w+2*b,h+2*b)
  c.shadowColor='transparent'
  c.drawImage(text,-w/2,-h/2,w,h)
  c.globalAlpha*=develop
  c.drawImage(paper,-w/2,-h/2,w,h);c.restore()
 }
 for(const p of poses)if(t<1.9&&(p.i===4||p.i===7))print(p)
 // An unbroken double row. Keep the same colour on each moving tile.
 const spin=e(.21,2.10),phase=spin*22
 function ribbon(u,v){
   const a=mix(1.94+(u-1)*11.9-.96*spin,1.26+(u-1)*T,m)
   const r=13*Math.exp(4.51*u),width=mix(.147*r,9,m)
   const xx=(mix(r,513,m)+v*width)*cos(a)+m*32*sin(a)
   const yy=(mix(.88*r,149,m)+v*width)*sin(a)-m*109*cos(a)
   return [xx,yy]
 }
 // Each tile releases a group of glyphs, each with its own final geographic cell.
 const release=(j,row)=>2.68+.54*(j+22)/64+row*.061+.15*hash(j+84*row)
 for(let j=-22;j<64;j++){
  const lo=Math.max(0,(j+phase)/64),hi=Math.min(1,(j+phase+1.012)/64)
  if(hi<=lo)continue
  for(let row=0;row<2;row++){
   const start=release(j,row),fall=e(start,start+.31)
   if(fall>=1)continue
   c.globalAlpha=gate*(1-fall)*smooth(lo*7)
   c.beginPath()
   for(let k=0;k<=5;k++)c.lineTo(...ribbon(mix(lo,hi,k/5),row-1+.49*fall))
   for(let k=5;k>=0;k--)c.lineTo(...ribbon(mix(lo,hi,k/5),row+.009-.49*fall))
   c.closePath();c.fillStyle=(j+row)%2?'#1c1932':'#fff6de';c.fill()
  }
 }
 // Project the two halves of the tilted orbit on opposite sides of the opaque globe.
 function orbitHalf(back){
  c.save()
  c.globalAlpha=.73*e(2.68,3.63)
  c.strokeStyle='#9078bf';c.lineWidth=1.6
  c.beginPath();c.ellipse(0,0,rx,ry,incline,back?PI:0,back?T:PI);c.stroke()
  c.restore()
  for(const p of poses){
   if(p.behind===back && (t>=1.9 || (p.i!==4 && p.i!==7)))print(p)
  }
 }
 orbitHalf(true)
 const grow=e(2.66,4.21),radius=318*grow
 if(grow){
  c.save();c.globalAlpha=e(2.85,3.68);c.fillStyle='#175bad'
  c.beginPath();c.arc(0,0,radius,0,T);c.fill();c.restore()
  c.textAlign='center';c.textBaseline='middle';c.font='bold 11px monospace'
  const rot=.19-.67*(1-grow)+.102*(t-4),lat=.82,sl=sin(lat),cl=cos(lat)
  for(let i=0;i<cells.length;i++){
   const {x:X,y:Y,z:Z,seed}=cells[i],k=(i*37)%128,j=(k>>1)-22,row=k%2
   const start=release(j,row)+.13*seed,f=e(start,start+.76+seed*.17)
   if(f===0)continue
   const longitude=Math.round((Math.atan2(X,Z*cl+Y*sl)+rot)*180/PI+540)%360
   const latitude=Math.round(Math.asin((Z*sl-Y*cl)/318)*180/PI)+90
   const ground=land[latitude][longitude],light=Math.max(0,.3-X*.0011-Y*.0008+Z*.00141)
   let tx=X*grow,ty=Y*grow
   if(f<1){
    const [sx,sy]=ribbon((j+phase+seed)/64,row-1+hash(i+234))
    const curve=sin(f*PI)
    tx=mix(sx,tx,f)-curve*(sy*.44+62*(seed-.5))
    ty=mix(sy,ty,f)+curve*(sx*.44+52*(seed-.5))
   }
   c.globalAlpha=smooth(f*5)
   const ink=ground?[221,242,154]:[108,195,250]
   const chars=ground?'.:+xo#%@':'·.:+'
   c.fillStyle=f<.49?((j+row)%2?'#191550':'#fff7c4'):'rgb('+ink.map(v=>Math.round(v*(.6+light*.46))).join(',')+')'
   c.fillText(f<.63?'*#+0x.:'[i%7]:chars[Math.min(chars.length-1,Math.floor(light*chars.length))],tx,ty)
  }
 }

 function photo(i,x,y,w,a,opacity,yaw){
  if(w<2||opacity<=0)return
  c.save();c.translate(x,y);c.rotate(a);c.transform(cos(yaw),0,sin(yaw)*.21,1,0,0);c.globalAlpha=opacity
  const h=w/1.62,b=w*(.035-.009*pullFrame)
  c.shadowColor='rgba(15,16,55,'+.37*(1-m)+')';c.shadowBlur=18;c.shadowOffsetY=8
  c.fillStyle='#fff9eb';c.fillRect(-w/2-b,-h/2-b,w+2*b,h+2*b)
  if(i===0&&w>700)c.filter='blur('+Math.min(4,(w-700)/300)+'px)'
  c.shadowColor='transparent';const im=images.alpine,sh=Math.min(im.height,im.width/1.62)
  c.drawImage(im,0,(im.height-sh)/2,im.width,sh,-w/2,-h/2,w,h)
  c.restore()
 }
 orbitHalf(false)
 // Near plane sweeps past the camera while the two orbiting prints continue behind it.
 const fly=e(.98,2.03)
 if(t<2.42){
  const sweep=e(1.84,2.32),width=2100*fly**3
  photo(0,130*sin(PI*fly)-2180*sweep,44*sin(T*fly)-125*sweep,width,-.27+.33*fly+.14*sweep,e(.87,1.38),.48*(1-fly))
 }
 if(mask<1220){
  c.globalAlpha=1
  const fade=c.createRadialGradient(0,0,mask*.52,0,0,mask)
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'rgba(255,255,255,0)')
  c.globalCompositeOperation='destination-in'
  c.fillStyle=fade;c.fillRect(-mask,-mask,mask*2,mask*2)
 }
 c.restore()
}

function finish(){
 if(!flight)return
 cancelAnimationFrame(flight.frame)
 canvas.remove()
 if(desktop){
  desktop.style.transform=flight.transform
  desktop.style.transformOrigin=flight.pivot
 }
 document.documentElement.style.overflow=flight.overflow
 document.documentElement.classList.remove('portal-in-transit')
 delete window.portalClock
 flight=null
}
function start(link){
 if(flight)return
 const current=flight={overflow:document.documentElement.style.overflow,transform:desktop?.style.transform,pivot:desktop?.style.transformOrigin}
 const target=link?.getBoundingClientRect()
 document.documentElement.style.overflow='hidden'
 document.documentElement.classList.add('portal-in-transit')
 W=innerWidth;H=innerHeight
 const ratio=Math.min(devicePixelRatio,1600/W,1200/H)
 canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
 const stage=document.querySelector('#stage')?.getBoundingClientRect()
 const radius=stage?Math.min(stage.width*(W<=720?.36:.31),stage.height*.47):318
 dest={x:stage?stage.left+stage.width*(W<=720?.54:.535):W*.535,y:stage?stage.top+stage.height/2:H*.53,scale:radius/318,rx:stage?Math.min(stage.width*.365/radius*318,465):465}
 origin=target?{x:target.left+target.width*.5,y:target.top+target.height*.63}:dest
 if(desktop){
  const bounds=desktop.getBoundingClientRect()
  desktop.style.transformOrigin=(origin.x-bounds.left)+'px '+(origin.y-bounds.top)+'px'
 }else window.portalClock=1.9
 if(arrival)canvas.style.background='center / cover url("assets/photography/alpine.webp")'
 document.body.append(canvas)
 // Exchange documents while the forest print fills both viewports.
 const go=()=>{
  const url=new URL(link.getAttribute('href'),location.href)
  url.hash='portal'
  location.assign(url.href)
 }
 load().then(()=>{
  if(flight!==current)return
  prepare()
  const startTime=performance.now()
  function tick(now){
   if(current!==flight)return
   const t=(arrival?1.9:0)+Math.max(0,now-startTime)/1000
   if(reduced.matches||W!==innerWidth||H!==innerHeight||t>=4.36){
    finish()
    if(link)location.assign(link.getAttribute('href'))
    return
   }
   if(arrival)window.portalClock=t
   render(arrival?t:Math.min(t,1.9))
   if(link&&t>=1.9){go();return}
   if(arrival)canvas.style.background='none'
   canvas.style.opacity=1-smooth((t-4.02)/.34)
   current.frame=requestAnimationFrame(tick)
  }
  tick(startTime)
 }).catch(()=>{
  if(flight!==current)return
  finish()
  if(link)location.assign(link.getAttribute('href'))
 })
}
window.addEventListener('pagehide',finish)
if(arrival){
 history.replaceState(history.state,'',location.pathname+location.search)
 if(!reduced.matches)start()
}else{
 for(const link of document.querySelectorAll('.arch-entry a,.photography-fallback')){
  link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduced.matches||document.body.classList.contains('paused'))return
   e.preventDefault()
   start(link)
  })
 }
}
})()
