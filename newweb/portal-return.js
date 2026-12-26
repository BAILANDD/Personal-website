(() => {
  const $ = (s) => document.querySelector(s);
  const root = document.documentElement,
    home = $('.desktop'),
    link = $('.desktop-return');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  // Both documents draw the same full-screen spiral at the handoff.
  const handoff = 1.19;
  let cleanup;
  window.addEventListener('pagehide', () => cleanup?.());
  if (home) {
    if (root.classList.contains('orbit-return')) {
      try {
        start();
      } finally {
        root.classList.remove('orbit-return');
      }
    }
  } else if (link) {
    link.addEventListener('click', (ev) => {
      if (
        ev.defaultPrevented ||
        ev.button ||
        ev.ctrlKey ||
        ev.metaKey ||
        ev.shiftKey ||
        ev.altKey ||
        reduced.matches ||
        cleanup ||
        window.portalClock != null
      )
        return;
      const state = $('#stage').orbitState?.();
      if (!state?.radius) return;
      try {
        start(state);
        ev.preventDefault();
      } catch {
        cleanup?.();
      }
    });
  }
  function start(state) {
    const W = innerWidth,
      H = innerHeight,
      K = Math.min(W / 1280, H / 720),
      { PI, sin, cos } = Math,
      T = 2 * PI;
    const stage = $('#stage'),
      box = stage?.getBoundingClientRect(),
      map = $('#map');
    const anchor = $('.arch-entry:not([hidden]) a path') || $('.photography-fallback');
    const gate = anchor?.getBoundingClientRect() || { left: 0, top: 0, width: 0, height: 0 };
    const X = home ? W * 0.5 : box.left + state.cx,
      Y = home ? H * 0.49 : box.top + state.cy;
    const R = state?.radius || 1;
    const A = home ? 0 : Math.min(box.width * 0.365, R * 1.462),
      B = R * 0.673;
    const gx = gate.left + gate.width * 0.5,
      gy = gate.top + gate.height * 0.62;
    const prints = (state?.films || [])
      .filter((f) => Number.isFinite(f.orbitAngle) && f.firstChild.naturalWidth)
      .map((f) => {
        const a = f.orbitAngle,
          img = f.firstChild,
          can = document.createElement('canvas');
        can.width = 480;
        can.height = 296;
        const c = can.getContext('2d'),
          z = Number(img.style.transform.match(/[\d.]+/)?.[0] || 1),
          origin = (img.style.transformOrigin || '50% 50%').split(' ').map(parseFloat);
        c.fillStyle = '#fff9e7';
        c.fillRect(0, 0, 480, 296);
        c.beginPath();
        c.rect(9, 9, 462, 278);
        c.clip();
        const fit = Math.max(462 / img.naturalWidth, 278 / img.naturalHeight),
          iw = img.naturalWidth * fit,
          ih = img.naturalHeight * fit;
        c.translate(9 + (462 * origin[0]) / 100, 9 + (278 * origin[1]) / 100);
        c.scale(z, z);
        c.translate((-462 * origin[0]) / 100, (-278 * origin[1]) / 100);
        c.drawImage(img, (462 - iw) / 2, (278 - ih) / 2, iw, ih);
        return { a, can, width: f.offsetWidth, overview: f.hasAttribute('data-slot') };
      });
    const canvas = document.createElement('canvas'),
      c = canvas.getContext('2d'),
      d = Math.min(devicePixelRatio, 1.5);
    canvas.width = W * d;
    canvas.height = H * d;
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100000';
    document.body.append(canvas);

    const mix = (a, b, t) => a + (b - a) * t,
      cl = (x) => Math.max(0, Math.min(1, x)),
      smooth = (x) => ((x = cl(x)), x * x * x * (10 + x * (-15 + 6 * x)));
    const stars = Array.from({ length: 245 }, (_, i) => [i * 2.4, (i * 0.61803) % 1, i % 9]);
    const pinLayer = document.createElement('div');
    pinLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:100001';
    document.body.append(pinLayer);
    document.querySelectorAll('.stage .pin:not([hidden])').forEach((el) => {
      const rect = el.getBoundingClientRect(),
        copy = el.cloneNode(true);
      copy.style.left = rect.left + rect.width / 2 + 'px';
      copy.style.top = rect.top + rect.height / 2 + 'px';
      pinLayer.append(copy);
    });
    const oldOverflow = root.style.overflow;
    const oldVisibility = stage?.style.visibility;
    const oldTransform = home?.style.transform,
      oldPivot = home?.style.transformOrigin;
    let raf;
    cleanup = () => {
      cancelAnimationFrame(raf);
      canvas.remove();
      pinLayer.remove();
      root.style.overflow = oldOverflow;
      if (stage) {
        stage.style.visibility = oldVisibility;
        state.departure.speed = 0;
      }
      if (home) {
        home.style.transform = oldTransform;
        home.style.transformOrigin = oldPivot;
        root.classList.remove('portal-in-transit');
      }
      cleanup = null;
    };
    if (stage) stage.style.visibility = 'hidden';
    if (home) root.classList.add('portal-in-transit');
    root.style.overflow = 'hidden';
    const start = performance.now();
    const sky = c.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(W, H) * 0.6);
    sky.addColorStop(0, '#19134f');
    sky.addColorStop(0.38, '#193caa');
    sky.addColorStop(1, '#1587ef');
    function paint(t) {
      const e = (a, b) => smooth((t - a) / (b - a)),
        turn = e(0.03, 1.29),
        shrink = e(0.16, 1.18),
        twist = e(0.31, handoff),
        exit = e(handoff, 2.15),
        roll = -0.21 - 0.24 * sin(twist * PI);
      const x = mix(mix(X, W * 0.5, twist), gx, exit),
        y = mix(mix(Y, H * 0.49, twist), gy, exit);
      const scale = Math.exp(2.95 * (1 - exit));
      pinLayer.style.opacity = 1 - e(0, 0.25);
      if (state) state.departure.speed = 0.00015 + 0.0038 * shrink;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, W, H);
      if (home) {
        home.style.transformOrigin = gx + 'px ' + gy + 'px';
        home.style.transform =
          'translate(' +
          (x - gx) +
          'px,' +
          (y - gy) +
          'px) rotate(' +
          0.115 * sin(exit * PI) +
          'rad) scale(' +
          scale +
          ')';
      }
      c.save();
      c.translate(x, y);
      const mask = mix(Math.hypot(W, H), Math.max(20, gate.width * 0.46) * scale, e(handoff, 1.67));
      c.beginPath();
      c.arc(0, 0, mask, 0, T);
      c.clip();
      c.fillStyle = sky;
      c.globalAlpha = e(0, 0.53);
      c.fillRect(-W, -H, W * 2, H * 2);
      const unit = Math.max(0.47, K);
      for (const [a, p, i] of stars) {
        const u = (p + 2 - 0.38 * twist - 0.32 * exit) % 1,
          r = (0.014 + u * u) * Math.hypot(W, H) * 0.71;
        c.save();
        c.rotate(a + 0.75 * twist);
        c.translate(r, 0);
        c.globalAlpha = e(0.1, 0.63) * (0.35 + 0.65 * u);
        c.fillStyle = i ? '#fff8dc' : '#ffe526';
        if (i) c.fillRect(0, 0, unit * (2 + 24 * sin(twist * PI) * u), unit * 1.3);
        else {
          c.rotate(-a);
          const s = (4 + 10 * u) * unit;
          c.beginPath();
          c.moveTo(0, -s);
          for (let j = 0; j < 4; j++) {
            c.quadraticCurveTo(0, 0, s, 0);
            c.rotate(PI / 2);
          }
          c.fill();
        }
        c.restore();
      }
      c.rotate(roll);
      const fall = 1 - e(1.03, 1.89),
        thick = e(0.045, 0.67);
      function point(u, v) {
        u = cl(u);
        const radius = mix(1, 0.035 + 2.65 * u ** 2.4, twist) * fall;
        const angle = u * T * (1 + 1.18 * twist) - twist * 3.65 - 2 * exit;
        const width = (0.72 + thick * unit * (22 + 14 * sin(angle)) * (1 + twist)) * radius * v;
        return [
          (mix(A, W * 0.53, twist) * radius + width) * cos(angle),
          (mix(B, H * 0.47, twist) * radius + width) * sin(angle),
        ];
      }
      function road(back) {
        c.globalAlpha = 1;
        for (let i = -4; i < 120; i++) {
          const phase = (turn * 14) % 2,
            u = (i + phase * 2) / 120;
          if (u >= 0.5 !== back) continue;
          for (let j = -1; j <= 0; j++) {
            c.beginPath();
            for (const [s, v] of [
              [u, j],
              [u + 1 / 120, j],
              [u + 1 / 120, j + 1],
              [u, j + 1],
            ])
              c.lineTo(...point(s, v));
            c.closePath();
            c.fillStyle = c.strokeStyle = !thick
              ? '#967fc1'
              : (Math.floor(i / 2) + j) % 2
                ? '#171530'
                : '#fff5de';
            c.lineWidth = 0.55;
            c.fill();
            c.stroke();
          }
        }
      }
      const poses = prints
        .map(({ a, can, width, overview }) => {
          const angle = a + 0.28 * t + 2.18 * turn,
            z = sin(angle),
            sweep = e(0.29 + 0.155 * (1 - sin(a)), 1.02 + 0.17 * (1 - sin(a)));
          const r = 1 + 3.25 * sweep ** 2;
          return {
            can,
            z,
            angle,
            sweep,
            px: A * cos(angle) * r,
            py: B * z * r,
            width: width * (overview ? (145 + 36 * z) / 193 : 0.72 + 0.23 * z) * (1 + 2.9 * sweep ** 2),
          };
        })
        .sort((a, b) => a.z - b.z);
      function photos(back) {
        for (const p of poses) {
          if (p.z < 0 !== back) continue;
          c.save();
          c.translate(p.px, p.py);
          c.rotate(0.105 + 0.086 * sin(p.angle + 0.4) + p.sweep * 0.35);
          c.globalAlpha = 1 - smooth((p.sweep - 0.73) / 0.27);
          c.shadowColor = '#10133570';
          c.shadowBlur = 7;
          c.shadowOffsetY = 4;
          c.drawImage(p.can, -p.width / 2, -p.width * 0.308, p.width, p.width * 0.616);
          c.restore();
        }
      }
      road(true);
      photos(true);
      if (map) {
        c.save();
        c.rotate(-roll);
        c.globalAlpha = 1;
        const r = R * (1 - 0.976 * shrink);
        c.scale(r / R, r / R);
        c.beginPath();
        c.arc(0, 0, R, 0, T);
        c.clip();
        c.drawImage(map, box.left - X, box.top - Y, box.width, box.height);
        c.restore();
      }
      road(false);
      photos(false);
      c.rotate(-roll);
      const pulse = e(0.67, 1.16) * (1 - e(1.18, 1.86));
      if (pulse) {
        const s = unit * (14 + 34 * pulse);
        c.globalAlpha = pulse;
        c.fillStyle = '#fff6a4';
        c.shadowBlur = 18;
        c.shadowColor = '#fff';
        c.beginPath();
        c.moveTo(0, -s);
        for (let i = 0; i < 4; i++) {
          c.quadraticCurveTo(0, 0, s, 0);
          c.rotate(PI / 2);
        }
        c.fill();
      }
      if (t > handoff) {
        c.globalCompositeOperation = 'destination-in';
        c.globalAlpha = 1;
        c.shadowBlur = 0;
        const fade = c.createRadialGradient(0, 0, mask * 0.52, 0, 0, mask);
        fade.addColorStop(0, 'white');
        fade.addColorStop(1, 'transparent');
        c.fillStyle = fade;
        c.fillRect(-mask, -mask, 2 * mask, 2 * mask);
      }
      c.restore();
      canvas.style.opacity = 1 - e(1.48, 1.87);
    }

    function run(now) {
      const t = (home ? handoff : 0) + Math.max(0, now - start) / 1000;
      if (reduced.matches || W !== innerWidth || H !== innerHeight || t >= 2.16) {
        cleanup();
        if (link) location.assign(link.href);
        return;
      }
      if (!home && t >= handoff) {
        paint(handoff);
        const url = new URL(link.href);
        url.hash = 'return-orbit';
        location.assign(url.href);
        return;
      }
      paint(t);
      raf = requestAnimationFrame(run);
    }
    run(start);
  }
})();
