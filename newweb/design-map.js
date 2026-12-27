(() => {
  const designIds = ['tastoid','laststop','corallo','scomparsa','suicidio','lillit','mengyouji'];
  // Clip the three illustrated stops from the approved collage in its own coordinate space.
  const cutouts = {
    tastoid: ['35 233 430 300','M40 422 L55 385 95 358 112 347 96 280 107 263 158 258 215 237 278 246 358 268 408 318 418 344 396 362 445 387 464 427 455 476 425 516 363 508 316 525 280 517 228 531 172 511 119 528 56 510Z'],
    laststop: ['430 193 783 539','M440 591 L456 559 479 541 488 449 506 434 498 384 482 366 493 334 557 277 628 274 675 239 700 209 740 213 758 232 809 250 927 199 978 209 1054 263 1092 265 1150 317 1204 409 1182 509 1205 582 1167 609 1110 630 1088 675 1055 694 998 674 939 689 862 678 780 695 722 728 637 698 564 642 490 646 443 620Z'],
    corallo: ['1228 251 427 358','M1258 532 L1280 512 1244 480 1265 456 1297 451 1307 423 1340 387 1318 352 1365 301 1389 292 1396 274 1414 269 1429 282 1444 268 1463 269 1473 256 1492 260 1502 279 1519 282 1538 315 1504 362 1515 381 1501 420 1516 452 1558 479 1575 496 1632 508 1620 518 1558 526 1596 541 1543 555 1532 584 1479 577 1432 574 1394 582 1328 590 1294 562Z']
  };
  function artwork(id,project) {
    if (project.activities) return '<span class="campaign-stack">'+project.activities.map(a=>
      `<img src="${a.banner}" alt="" draggable="false">`).join('')+'</span>';
    if (['merchant-operations','bar-events','jidaichufa'].includes(id))
      return `<img class="case-sticker" src="assets/operations/${id}.webp" alt="" draggable="false">`;
    if (cutouts[id]) {
      const [box,path] = cutouts[id];
      return `<svg viewBox="${box}" aria-hidden="true"><clipPath id="cut-${id}"><path d="${path}"/></clipPath>
        <path d="${path}" stroke="#fff6e5" stroke-width="12" stroke-linejoin="round"/>
        <image href="assets/design-map.png" width="1672" height="941" clip-path="url(#cut-${id})"/></svg>`;
    }
    return `<span class="map-print"><img draggable="false" alt="" src="${project.thumbnail}"></span>`;
  }

  // Both rows share one centreline. Shift the tile boundaries along it, keeping the bends under the pins.
  const roadY = x => 704-133*Math.exp(-(((x-256)/188)**2))-96*Math.exp(-(((x-1415)/190)**2))+23*Math.cos((x-836)/59);
  function createRoad(svg) {
    const y=roadY;
    const edge = (x,d) => {
      const slope = (y(x+1)-y(x-1))/2, unit = d/Math.hypot(1,slope);
      return (x-slope*unit).toFixed(1)+','+(y(x)+unit).toFixed(1);
    };
    const line = Array.from({length:229},(_,i)=>edge(i*8-76,0)).join(' ');
    svg.innerHTML = `<polyline points="${line}" stroke="#fff2db" stroke-width="65" fill="none"/><path fill="#211f20"/>`;
    function draw(offset) {
      const phase=offset%76;
      let path='';
      for(let i=-4;i<49;i++) {
        const x=i*38+phase, d=i%2 ? 32 : -32;
        path+='M'+edge(x,0)+'L'+edge(x,d)+' '+edge(x+19,d)+' '+edge(x+38,d)+' '+edge(x+38,0)+' '+edge(x+19,0)+'Z';
      }
      svg.lastChild.setAttribute('d',path);
    }
    return draw;
  }

  function flower(side) {
    // One continuous silhouette keeps all six inner petal seams identical.
    const point=(i,x,y)=>{
      const a=i*Math.PI/3;
      return [50+x*Math.cos(a)-y*Math.sin(a),50+x*Math.sin(a)+y*Math.cos(a)].join(' ');
    };
    const petals=Array.from({length:6},(_,i)=>
      `C${point(i,-29,-57)} ${point(i,29,-57)} ${point(i+1,-11,-19)}`).join(' ');
    return `<svg class="map-flower ${side}" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M39 31${petals}Z" fill="#fff4e2" stroke="#332131" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="50" cy="50" r="16" fill="#ffca32"/></svg>`;
  }

  window.createDesignMap = (dialog,eject,open) => {
    const ops=dialog.dataset.workspace==='operations';
    const projects=ops?window.OPERATIONS_CASES:window.PORTFOLIO_PROJECTS;
    const ids=ops?Object.keys(projects):designIds;
    const count=ids.length;
    const wrap=n=>((n%count)+count)%count;
    const nearest=n=>wrap(n+count/2)-count/2;
    const map=document.createElement('section');
    map.className='design-map';
    map.roadY=roadY;
    map.setAttribute('aria-label','作品地图');
    map.innerHTML=`<div class="map-clouds"></div>
      <svg class="map-hills" viewBox="0 0 1672 941" preserveAspectRatio="none">
      <path fill="#cfe924" stroke="#fff6dc" stroke-width="9" d="M-12 818L173 753 267 816 414 776 552 862 649 824 762 860 957 876 1130 827 1237 844 1391 785 1495 802 1685 724V960H-12Z"/>
      <path fill="#e6f346" stroke="#fff6dc" stroke-width="7" d="M-12 917L290 866 401 883 635 825 753 862 944 873 1111 822 1258 857 1374 866 1484 852 1685 906V960H-12Z"/>
      </svg>
      <header>ZHUANZ / ${ops?'OPERATIONS':'DESIGN'}.DSK</header><button class="map-eject" title="退盘并返回桌面 (Esc)">退盘</button>
      <h1 aria-live="polite"></h1><span class="map-sparks">✦</span>
      <svg class="map-road" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true"></svg>
      ${flower('')}${flower('right')}<span class="map-smile">☺</span>
      <button class="map-enter">${ops?'进入案例':'进入作品'} ↗</button><nav aria-label="选择作品"></nav>`;
    const title=map.querySelector('h1'),nav=map.querySelector('nav'),exit=map.querySelector('.map-eject');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const road=createRoad(map.querySelector('.map-road'));
    const compact=matchMedia('(max-aspect-ratio:6/5)');
    const single=matchMedia('(max-width:760px) and (max-aspect-ratio:6/5)');
    let index=ops?0:1, position=index, target=index, frame, drag, dragged=false;
    const pins=[];
    const stops=ids.map((id,i)=>{
      const project=projects[id],name=project.title;
      const stop=document.createElement('button');
      stop.className='map-stop';
      stop.dataset.id=id;
      stop.setAttribute('aria-label',name);
      stop.innerHTML=artwork(id,project);
      stop.onclick=()=>i===index?enter():select(i);
      map.append(stop);
      const dot=document.createElement('button');
      dot.setAttribute('aria-label',name);
      dot.onclick=()=>select(i);
      nav.append(dot);
      const pin=document.createElement('button');
      pin.className='pin';
      pin.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span>';
      pin.onclick=stop.onclick;
      map.append(pin);
      pins.push(pin);
      return stop;
    });

    // Keep a continuous position across the loop. Wrap each item only outside the viewport.
    function caption(active){
      const id=ids[active], project=projects[id];
      if(title.dataset.id!==id){
        Array.from(nav.children).forEach((dot,j)=>dot.setAttribute('aria-current',String(j===active)));
        title.textContent=project.title;
        title.dataset.id=id;
        title.style.setProperty('--length',Math.max(9,project.title.length));
        if(!reduced.matches)title.animate([{opacity:0,translate:'0 15px'},{opacity:1,translate:'none'}],{duration:280});
      }
    }
    function layout(value) {
      position=value;
      if(dragged && drag)caption(wrap(Math.round(value)));
      const small=compact.matches, solo=single.matches;
      road(-value*380);
      stops.forEach((stop,j)=>{
        const d=nearest(j-value), distance=Math.abs(d), t=Math.min(1,distance);
        const pin=pins[j];
        const x=d*(solo?100:small?34:37.5);
        const top=solo?10:small?59*t:(d<0?-13:-10)*t;
        const center=ids[j]==='laststop'?1:small ? .83:.91;
        const side=solo ? center*.9 : small ? .385:d<0?.535:.58;
        const scale=center+(side-center)*t;
        stop.style.transform=`translate(${x/(small ? .82:.46)}%,${top}%) scale(${scale})`;
        stop.style.zIndex=distance<.5?3:2;
        pin.style.left=50+x+'%';
        const y=roadY(836+x*16.72/1.08)/941;
        pin.style.top=(small?44+40*y:100*y)+'%';
        pin.style.scale=1-.15*t;
        stop.style.visibility=pin.style.visibility=distance>=(solo?1:1.95)?'hidden':'';
      });
    }
    function select(i,animate=true){
      cancelAnimationFrame(frame);
      target+=nearest(i-target);
      index=wrap(target);
      caption(index);
      stops.forEach((stop,j)=>{
        const pos=nearest(j-index),pin=pins[j];
        stop.dataset.pos=pos;
        stop.inert=pin.inert=Math.abs(pos)>1;
        pin.className='pin '+(['prev','current','next'][pos+1]||'');
        pin.setAttribute('aria-label',(pos?'切换到 ':'进入 ')+projects[ids[j]].title);
      });
      if(!animate||reduced.matches||position===target)return layout(target);
      const start=performance.now(),from=position;
      function tick(now){
        if(!map.isConnected)return;
        const t=Math.min(1,Math.max(0,now-start)/460);
        layout(from+(target-from)*(1-(1-t)**3));
        if(t<1)frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }
    function enter(){
      const id=ids[index];
      open(id,projects[id].title,map.querySelector('.map-enter'));
    }
    map.querySelector('.map-enter').onclick=enter;
    exit.onclick=eject;
    map.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        select(index+(e.key==='ArrowRight'?1:-1));
        stops[index].focus({preventScroll:true});
      }
    });
    map.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      dragged=false;
      if(e.target.closest('nav,.map-enter,.map-eject'))return;
      drag={x:e.clientX,id:e.pointerId,step:map.clientWidth*(single.matches ? .65 : compact.matches ? .34:.375)};
    };
    map.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x;
      if(!dragged){
        if(Math.abs(dx)<6)return;
        cancelAnimationFrame(frame);
        drag.start=position;
        dragged=true;
        map.setPointerCapture(e.pointerId);
        map.classList.add('panning');
      }
      layout(drag.start-dx*.65/drag.step);
    };
    map.onpointerup=map.onpointercancel=map.onlostpointercapture=e=>{
      // Ignore the child losing implicit touch capture when the map takes over.
      if(e.type==="lostpointercapture"&&e.target!==map)return;
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      drag=null;
      map.classList.remove('panning');
      if(!dragged)return;
      let next=target;
      if(e.type==='pointerup'&&Math.abs(dx)>Math.min(64,innerWidth*.12)){
        next=Math.round(position);
        if(next===target)next-=Math.sign(dx);
      }
      target=Math.round(position);
      select(next);
    };
    map.addEventListener('click',e=>{if(dragged&&e.detail)e.stopImmediatePropagation()},true);
    dialog.append(map);
    select(index,false);
    const observer=new ResizeObserver(()=>layout(position));
    observer.observe(map);
    map.dispose=()=>{observer.disconnect();cancelAnimationFrame(frame);map.remove()};

    return map;
  };
})();
