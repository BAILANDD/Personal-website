(() => {
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x*x*(3-2*x);
  const mix = (a,b,t) => a+(b-a)*t;

  window.startWorkspaceDisk = (dialog, tile, close, open) => {
    const design = dialog.dataset.workspace === 'design';
    const desktop = tile.closest('.desktop');
    const width = desktop.clientWidth, height = desktop.clientHeight;
    const {scale,offsetX,offsetY} = sceneGeometry(width,height);
    // Drive and LED coordinates are measured on the 1280px-wide reference desktop.
    const pc = desktop.classList.contains('phone-scene')
      ? desktop.querySelector('.phone-pc').getBoundingClientRect() : null;
    const unit = pc ? pc.width / 695 : scale * 1672 / 1280;
    const driveX = pc ? pc.left + pc.width*.817 : offsetX + 922*unit;
    const driveY = pc ? pc.top + pc.height*.332 : offsetY + 319*unit;
    if (scrollY > 1 ||
        document.querySelector('.design-workspace[open], .utility-window:not([hidden])')) return;

    const disk = new Image();
    disk.src = design ? 'assets/design-disk.svg' : 'assets/operations-disk.svg';
    disk.className = 'disk-object';
    disk.alt = '';
    const led = document.createElement('div');
    led.className = 'disk-led';
    Object.assign(led.style, {left:(pc ? pc.left+pc.width*.864 : offsetX+956*unit)+'px',
      top:(pc ? pc.top+pc.height*.423 : offsetY+394*unit)+'px',
      width:9*unit+'px',height:9*unit+'px'});
    const map = window.createDesignMap(dialog,eject,open);
    const one=q=>map.querySelector(q)
    const all=q=>Array.from(map.querySelectorAll(q))
    const road=one('.map-road'), hills=all('.map-hills path'), title=one('h1')
    const pins=all('.pin'),prints=all('.map-stop'),dots=all('nav button')
    const extras=all('.map-flower,.map-smile,.map-sparks')
    const controls=all('header,.map-eject,.map-enter')
    const clouds=one('.map-clouds')
    const paper=document.createElement('div')
    paper.style.cssText='position:absolute;inset:0;pointer-events:none;background:#fff5db'
    dialog.prepend(paper)
    const star=document.createElement('span')
    star.setAttribute('aria-hidden','true')
    star.style.cssText='position:absolute;z-index:7;color:#ffeb21;font-size:5vw;line-height:1;text-shadow:2px 3px 0 #221952;pointer-events:none'
    star.textContent='✦'
    map.append(star)
    const jitter=i=>Math.sin(183.27*i+17)*.37+Math.sin(77.83*i)*.22+Math.cos(i*.49)*.41
    // Each edge has a fixed paper profile. The centre splits first and the tear runs to both sides.
    let tearX,tearY,screenX=50,screenY=50
    function tear(t,lip){
      const points=[]
      for(const sign of [1,-1]){
        for(let i=0;i<=176;i++){
          const u=sign*(i/88-1)
          const x=tearX+u*54*Math.min(1,t*2.55)
          const opening=Math.max(0,87*t-25*u*u*Math.min(1,3*t))
          const edge=opening+Math.min(1,t*10)*(lip*(1.1+.64*jitter(i+34))+1.52*jitter(i+sign*55))
          const y=tearY-u*5+sign*edge+2*Math.sin(6*u)
          points.push(x.toFixed(2)+'% '+y.toFixed(2)+'%')
        }
      }
      return 'polygon('+points.join(',')+')'
    }
    function compose(){
      const u=(a,b)=>clamp((time-a)/(b-a)),s=(a,b)=>ease(u(a,b))
      const pop=(a,b,k=1.4)=>{const v=u(a,b)-1;return 1+(k+1)*v*v*v+k*v*v}
      tearX=50+(screenX-50)*(1-s(1050,1540))
      tearY=50+(screenY-50)*(1-s(1050,1540))
      const rip=s(1050,1810)
      dialog.style.opacity=time<=1050?'0':'1'
      paper.style.display=rip===1?'none':'block'
      paper.style.clipPath=rip===1?'none':tear(rip,1)
      map.style.clipPath=rip===1?'none':tear(rip,0)
      clouds.style.translate=(1-s(1160,2300))*-8+'% '+((1-s(1160,2300))*18)+'%'
      hills.forEach((h,i)=>{
        h.style.transform='translateY('+((1-pop(1450+i*115,2150+i*100,.72))*260)+'px)'
      })
      const sweep=s(1510,2230)
      road.style.clipPath='inset(0 '+(100*(1-sweep))+'% 0 0)'
      road.style.translate=-4*(1-sweep)+'% '+7*(1-sweep)+'%'
      const edge=1672*sweep
      const y=map.roadY(edge)
      const compact=width/height<=1.2
      star.style.left=(50+(sweep-.5)*108-4*(1-sweep))+'%'
      star.style.top=((compact?44:0)+(compact?40:100)*(y/941+.07*(1-sweep)))+'%'
      star.style.transform='translate(-50%,-50%) rotate('+(sweep*295)+'deg) scale('+Math.sin(Math.PI*sweep)+')'
      prints.forEach(item=>{
        const d=Number(item.dataset.pos)
        if(Math.abs(d)>1)return
        const start=d===0?1760:d<0?1670:1880
        const v=s(start,start+595),arc=Math.sin(Math.PI*v)
        const small=compact
        item.style.opacity=u(start,start+110)
        item.style.translate=((1-v)*(-d*(small?34:37.5))+d*arc*2.5)+'vw '+((1-v)*(d?(small?-18:14):17)-arc*(d?14:12))+'vh'
        item.style.rotate=((1-v)*(d?d*37:-14)+arc*(d?-d*12:8))+'deg'
        // Scale the artwork inside its button so its resting position stays aligned with the road.
        item.firstElementChild.style.scale=Math.max(.01,v+.31*arc)
      })
      const ink=s(1840,2480)
      title.style.clipPath='inset(-30% '+(111*(1-ink)-11)+'% -30% -10%)'
      title.style.translate=(-16*(1-ink))+'% '+(13*(1-ink))+'%'
      title.style.opacity=u(1840,1960)
      pins.forEach(pin=>{
        const a=pin.classList.contains('prev')?2070:pin.classList.contains('current')?2180:2300
        pin.style.transform='scale('+pop(a,a+365,1.85)+') rotate('+((1-s(a,a+320))*-22)+'deg)'
      })
      extras.forEach((el,i)=>{
        const start=1840+i*113
        el.style.transform='scale('+pop(start,start+490)+') rotate('+((1-s(start,start+530))*(i%2?58:-58))+'deg)'
      })
      controls.forEach((el,i)=>{
        const v=s(i===2?2310:2140,i===2?2690:2530)
        el.style.opacity=v;el.style.transform='translateY('+((1-v)*(i===2?24:-24))+'px)'
      })
      dots.forEach((dot,i)=>dot.style.transform='scale('+pop(2370+i*32,2600+i*32)+')')
    }
    function clean(){
      star.style.transform='scale(0)'
      dialog.style.removeProperty('opacity')
      dialog.style.removeProperty('clip-path')
      map.style.removeProperty('clip-path')
      paper.style.display='none'
      for(const el of [...controls,...hills,...extras,...dots,...pins])el.style.removeProperty('transform')
      for(const el of [clouds,road,title,...prints]){
        for(const prop of ['translate','rotate','opacity','clip-path'])el.style.removeProperty(prop)
      }
      for(const el of prints)el.firstElementChild.style.removeProperty('scale')
    }

    const rect = tile.getBoundingClientRect();
    const screen = desktop.querySelector('.screen').getBoundingClientRect();
    const cx = screen.left + screen.width/2, cy = screen.top + screen.height/2;
    const zoom = Math.max(width/screen.width,height/screen.height)*1.16;
    const duration = 2810;
    let time = 0, last = performance.now(), direction = 1, frame;
    const events = new AbortController();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    desktop.classList.add('disk-stage');
    desktop.append(disk,led);

    dialog.classList.add('disk-session','in-flight');

    dialog.style.opacity='0';
    dialog.showModal();

    function draw() {
      const s = (a,b) => ease(clamp((time-a)/(b-a)));
      const lean = s(0,730)-s(960,1710), push = s(1030,1810);
      const z = 1+.47*lean+(zoom-1)*push;
      const x = width/2-(mix(width/2,cx,push)+(driveX-cx)*(pc ? .92 : .51)*lean)*z;
      const y = height/2-(mix(height/2,cy,push)+(driveY-height/2)*lean)*z;
      desktop.style.transform = `translate(${x}px,${y}px) scale(${z})`;

      const a = s(65,755), insert = s(755,1030), arc = Math.sin(a*Math.PI);
      const dx = mix(rect.left+rect.width/2,driveX,a);
      const dy = mix(rect.top,driveY,a)-135*unit*arc;
      const size = mix(rect.height/140,.303*unit,a)+arc*.42*unit;
      disk.style.opacity = s(55,155)*(1-s(1000,1030));
      disk.style.clipPath = `inset(${insert*100}% 0 0)`;
      disk.style.transform = `translate(${dx}px,${dy}px) perspective(540px)
        rotateZ(${arc*19+s(350,755)*3}deg) rotateX(${s(350,755)*66}deg)
        scale(${size}) translateY(${-140*insert}px)`;
      disk.style.filter = `drop-shadow(2px ${3+9*arc}px 3px #32104655)`;
      tile.style.opacity = 1-s(55,175);
      tile.style.transform = `scale(${1-.12*s(0,90)})`;
      led.style.opacity = time>960 && time<1650 ? (Math.floor(time/72)%2 ? 1 : .25) : 0;

      const blend = s(1440,1790);
      const w = mix(screen.width*z,width,blend), h = mix(screen.height*z,height,blend);
      const left = mix(x+cx*z-w/2,0,blend), top = mix(y+cy*z-h/2,0,blend);
      dialog.style.clipPath = blend===1?'none':`inset(${top}px ${width-left-w}px ${height-top-h}px ${left}px round ${w*.08*(1-blend)}px)`;
      screenX=100*(left+w/2)/width;screenY=100*(top+h/2)/height;
      compose();
    }
    function settle() {
      cancelAnimationFrame(frame);
      time = duration;
      direction = 0;
      desktop.style.removeProperty('transform');
      compose();
      clean();
      dialog.classList.remove('in-flight');
    }
    function tick(now) {
      time = Math.max(0,Math.min(duration,time+Math.max(0,now-last)*direction));
      last = now;
      if (time === 0 && direction < 0) return close();
      if (time === duration) return settle();
      draw();
      frame = requestAnimationFrame(tick);
    }
    function eject() {
      if (direction < 0) return;
      if (reduced.matches || resized) return close();
      dialog.classList.add('in-flight');
      if (!direction) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
      direction = -1.3;
    }
    let resized = false;
    function stop() {
      resized = true;
      if (direction < 0) close();
      else settle();
    }
    window.addEventListener('resize',stop,{signal:events.signal});
    reduced.addEventListener('change',stop,{signal:events.signal});
    dialog.addEventListener('keydown',e=>{
      if (direction && e.key !== 'Escape') { e.preventDefault(); e.stopPropagation(); }
    },{capture:true,signal:events.signal});
    if ((!pc && driveX + 56*unit > width) || height > innerHeight + 1 || reduced.matches || document.body.classList.contains('paused')) stop();
    else { draw(); frame = requestAnimationFrame(tick); }
    return {eject, dispose() {
      events.abort();
      settle();
      disk.remove();
      led.remove();
      paper.remove();
      tile.style.removeProperty('opacity');
      tile.style.removeProperty('transform');
      desktop.classList.remove('disk-stage');
      dialog.classList.remove('disk-session');
      map.dispose();
    }};
  };
})();
