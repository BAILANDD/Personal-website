(() => {
  const motionOff = reduced => reduced.matches || document.body.classList.contains('paused');

  // Use viewport coordinates for both desktop panels and top-layer dialogs.
  function travelFrames(panel, source) {
    const rect = panel.getBoundingClientRect();
    const scale = clamp(Math.min(source.width / rect.width, source.height / rect.height), .12, .65);
    const x = source.left + source.width / 2 - rect.left - rect.width * scale / 2;
    const y = source.top + source.height / 2 - rect.top - rect.height * scale / 2;
    return [
      {opacity: 0, transform: `translate(${x}px,${y}px) scale(${scale})`},
      {opacity: 1, transform: 'none'}
    ];
  }

  function createDirectory(dialog, projects, routeFor, esc) {
    const list = dialog.querySelector('.design-files');
    const count = dialog.querySelector('.design-count');
    list.innerHTML = projects.map(([id, project]) => `<li><a href="${routeFor(id)}" data-design-route data-project="${esc(id)}">
      <span class="design-file-icon" aria-hidden="true"></span><span>${esc(project.title)}</span></a></li>`).join('');
    const links = Array.from(list.querySelectorAll('a'));
    if (count) count.textContent = projects.length + (projects.length === 1 ? ' project' : ' projects');

    list.addEventListener('keydown', event => {
      const index = links.indexOf(event.target);
      if (index < 0) return;
      const next = {
        ArrowUp: Math.max(0, index - 1), ArrowDown: Math.min(links.length - 1, index + 1),
        Home: 0, End: links.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      links[next].focus();
    });

    return function renderDirectory(selectedId) {
      for (const link of links) {
        if (link.dataset.project === selectedId) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    };
  }

  function createViewer(dialog, label, root, routeFor, detail, esc, reduced) {
    const path = dialog.querySelector('.design-path');
    const body = dialog.querySelector('.design-preview-scroll');
    const caption = dialog.querySelector('.design-viewer-name');
    const title = dialog.querySelector('.design-preview-title');
    const image = dialog.querySelector('.design-preview-image');
    const description = dialog.querySelector('.design-description');
    const metadata = dialog.querySelector('.design-meta');
    const tags = dialog.querySelector('.design-tags');
    const open = dialog.querySelector('.design-open');
    const art = image.parentElement;
    const info = dialog.querySelector('.design-preview-info');
    let selectedId, transition, copyTransition, scan, incoming;
    function clearScan() {
      scan?.cancel();
      incoming?.cancel();
    }

    function paint(project, source, alt) {
      const intro = project.sections?.[0]?.copy || project.copy?.overview || '';
      art.hidden = !source;
      if (source) image.src = source;
      else image.removeAttribute('src');
      image.alt = alt;
      title.textContent = project.title;
      description.textContent = detail ? intro.match(/^.+?[。！？]/)?.[0] || project.subtitle : project.subtitle;
      metadata.textContent = project.type ? project.type + ' · ' + project.year : (project.credit || '');
      metadata.hidden = !metadata.textContent;
      const keywords = ['TouchDesigner', '实时视觉', '数字媒介', '3D 建模', '数字绘制', '图像合成',
        '二手交易', '育儿', '梦境', '视觉叙事', '插画', 'Shader', '生成影像', 'AI 生成', '地铁', '角色 IP', '包装设计'];
      tags.innerHTML = keywords.filter(tag => intro.includes(tag)).slice(0, 3)
        .map(tag => `<li>${tag}</li>`).join('');
    }

    return {
      render(id, project, animate) {
        const captionText = project.title + ' — Project Viewer';
        if (caption.textContent !== captionText) caption.textContent = captionText;
        if (id === selectedId) return;
        path.innerHTML = `<a href="${root === 'design' ? routeFor(id) : '#' + root}" data-design-route data-directory>${label}</a>
          <span aria-hidden="true">/</span>
          <a class="design-path-project" href="${routeFor(id)}" data-design-route
            aria-current="page" title="${esc(project.title)}">${esc(project.title)}</a>`;
        if (detail) open.href = routeFor(id) + '?view=detail';
        else { open.dataset.project = id; open.dataset.title = project.title; }

        const source = root === 'design' ? (project.hero?.src || project.thumbnail) : (project.thumbnail || project.hero?.src || project.cover);
        const alt = source === project.hero?.src ? project.hero.alt : project.title;
        const outgoing = art.querySelector('.design-previous-cover');
        const readyCover = image.complete && image.naturalWidth ? image : outgoing;
        const previous = animate && !motionOff(reduced) && selectedId ? readyCover?.cloneNode() : null;
        transition?.cancel();
        clearScan();
        outgoing?.remove();

        if (previous) {
          previous.classList.add('design-previous-cover');
          previous.dataset.pending = '';
          previous.removeAttribute('data-design-cover');
          previous.alt = '';
          previous.setAttribute('aria-hidden', 'true');
          art.append(previous);
        }
        selectedId = id;
        paint(project, source, alt);
        if (root === 'design' && previous) {
          copyTransition?.cancel();
          copyTransition = info.animate([{opacity: .5, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
            {duration: 180, easing: 'ease-out'});
        }
        if (previous) {
          const reveal = () => {
            if (!previous.isConnected) return;
            delete previous.dataset.pending;
            if (motionOff(reduced)) { previous.remove(); return; }
            const timing = {duration: 310, easing: 'steps(18, end)'};
            if (root === 'design' && image.naturalWidth) {
              // Reveal both covers along the same horizontal scan, even at different aspect ratios.
              const height = Math.max(previous.offsetHeight, image.offsetHeight);
              incoming = image.animate([{clipPath: 'inset(0 0 100%)'},
                {clipPath: `inset(0 0 ${image.offsetHeight - height}px)`}], timing);
              scan = art.querySelector('.design-scan').animate([
                {opacity: 0, transform: 'translateY(0)'},
                {opacity: .85, offset: .12}, {opacity: .65, offset: .8},
                {opacity: 0, transform: `translateY(${height}px)`}
              ], timing);
              transition = previous.animate([{clipPath: 'inset(0 0 0)'},
                {clipPath: `inset(${height}px 0 0)`}], timing);
            } else {
              transition = previous.animate([{opacity: 1}, {opacity: 0}], {duration: 220, easing: 'ease-out'});
            }
            transition.onfinish = () => previous.remove();
          };
          image.decode().then(reveal, reveal);
        }
        body.scrollTop = 0;
      },
      reset() {
        transition?.cancel();
        clearScan();
        copyTransition?.cancel();
        art.querySelector('.design-previous-cover')?.remove();
      }
    };
  }

  function resizeHandles(label) {
    return ['n', 's', 'e', 'w', 'ne', 'nw', 'sw'].map(edge =>
      `<span class="design-resize" data-resize="${edge}" aria-hidden="true"></span>`).join('') +
      `<button class="design-resize design-grip" data-resize="se" type="button"
        title="拖动调整窗口大小" aria-label="调整 ${label} 大小，可使用方向键"></button>`;
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const viewport = () => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight
  });

  function resizedBounds(rect, dx, dy, edge, area, minWidth, minHeight) {
    const top = edge.includes('n') ? clamp(rect.top + dy, area.top ?? 0, rect.bottom - minHeight) : rect.top;
    const bottom = edge.includes('s') ? clamp(rect.bottom + dy, rect.top + minHeight, area.bottom ?? area.height) : rect.bottom;
    const left = edge.includes('w') ? clamp(rect.left + dx, area.left ?? 0, rect.right - minWidth) : rect.left;
    const right = edge.includes('e') ? clamp(rect.right + dx, rect.left + minWidth, area.right ?? area.width) : rect.right;
    return {left, top, width: right - left, height: bottom - top};
  }

  const arrowDirections = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};

  function enableWindowControls(dialog, directory, viewer, finishEntrance, isEntering) {
    const windows = [directory, viewer];
    const boundsOfDesktop = () => dialog.matches(':modal')
      ? new DOMRect(0, 0, document.documentElement.clientWidth, innerHeight)
      : dialog.parentElement.getBoundingClientRect();
    const offsets = new Map();
    const sized = new Set();
    const isCompact = () => getComputedStyle(viewer).display === 'contents';
    let dragging;
    let compact;

    function place(panel, rect) {
      const area = boundsOfDesktop();
      const top = clamp(rect.top, area.top, area.bottom - rect.height);
      const left = clamp(rect.left, area.left, area.right - rect.width);
      const bounds = panel.getBoundingClientRect();
      if (left === bounds.left && top === bounds.top) return;
      const offset = offsets.get(panel) || {x: 0, y: 0};
      const next = {x: offset.x + left - bounds.left, y: offset.y + top - bounds.top};
      offsets.set(panel, next);
      panel.style.translate = `${next.x}px ${next.y}px`;
    }

    function size(panel, width, height) {
      sized.add(panel);
      panel.classList.add('design-window-sized');
      panel.style.width = width + 'px';
      panel.style.height = height + 'px';
    }

    function adjust(panel, rect, dx, dy, edge) {
      if (!edge) {
        place(panel, {left: rect.left + dx, top: rect.top + dy, width: rect.width, height: rect.height});
        return;
      }

      const area = boundsOfDesktop();
      const minWidth = Math.min(area.width, panel === directory ? 175 : panel === viewer ? 340 : 285);
      const minHeight = Math.min(area.height, panel === directory ? 200 : 275);
      const bounds = resizedBounds(rect, dx, dy, edge, area, minWidth, minHeight);
      size(panel, bounds.width, bounds.height);
      place(panel, bounds);
    }

    function reset() {
      dragging = null;
      dialog.classList.remove('design-dragging', 'design-sizing');
      delete dialog.dataset.activeWindow;
      offsets.forEach((_, panel) => panel.style.removeProperty('translate'));
      offsets.clear();
      for (const panel of sized) {
        panel.classList.remove('design-window-sized');
        panel.style.removeProperty('width');
        panel.style.removeProperty('height');
      }
      sized.clear();
    }

    function bind(handle, target, key) {
      const edge = handle.dataset.resize;
      const activate = () => {
        finishEntrance();
        dialog.dataset.activeWindow = key;
      };
      handle.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || (!edge && event.target.closest('button')) || dragging) return;
        event.preventDefault();
        activate();
        const panel = target();
        dragging = {id: event.pointerId, x: event.clientX, y: event.clientY, panel, rect: panel.getBoundingClientRect()};
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener('pointermove', event => {
        if (dragging?.id !== event.pointerId) return;
        const dx = event.clientX - dragging.x;
        const dy = event.clientY - dragging.y;
        const mode = edge ? 'design-sizing' : 'design-dragging';
        if (!dialog.classList.contains(mode) && Math.hypot(dx, dy) < 3) return;
        dialog.classList.add(mode);
        adjust(dragging.panel, dragging.rect, dx, dy, edge);
        if (!edge) {
          dragging.x = event.clientX;
          dragging.y = event.clientY;
          dragging.rect = dragging.panel.getBoundingClientRect();
        }
      });
      for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        handle.addEventListener(eventName, event => {
          if (event.pointerId !== dragging?.id) return;
          dragging = null;
          dialog.classList.remove('design-dragging', 'design-sizing');
        });
      }
      if (edge && edge !== 'se') return;
      handle.addEventListener('keydown', event => {
        const direction = arrowDirections[event.key];
        if (event.target !== handle || !direction) return;
        event.preventDefault();
        activate();
        const step = event.shiftKey ? 30 : 8;
        const panel = target();
        adjust(panel, panel.getBoundingClientRect(), direction[0] * step, direction[1] * step, edge);
      });
    }

    for (const [key, panel] of [['directory', directory], ['viewer', viewer]]) {
      bind(panel.querySelector('.design-title'), () => isCompact() ? dialog : panel, key);
      panel.querySelectorAll('[data-resize]').forEach(handle => bind(handle, () => panel, key));
      const raise = () => { dialog.dataset.activeWindow = key; };
      panel.addEventListener('focusin', raise);
      panel.addEventListener('pointerdown', raise);
    }
    dialog.querySelectorAll(':scope > [data-resize]').forEach(handle => bind(handle, () => dialog, 'viewer'));

    const observer = new ResizeObserver(() => {
      if (!dialog.open) return;
      const nextCompact = isCompact();
      if (compact !== undefined && compact !== nextCompact) reset();
      compact = nextCompact;
      if ((!offsets.size && !sized.size) || dragging || isEntering()) return;
      const area = boundsOfDesktop();
      for (const panel of compact ? [dialog] : windows) {
        const rect = panel.getBoundingClientRect();
        const width = Math.min(rect.width, area.width);
        const height = Math.min(rect.height, area.height);
        if (width < rect.width || height < rect.height) size(panel, width, height);
        place(panel, {left: rect.left, top: rect.top, width, height});
      }
    });
    for (const panel of [dialog, ...windows]) observer.observe(panel);
    return reset;
  }

  function createProjectWindow(launcher, reduced, renderDetail) {
    const panel = document.createElement('dialog');
    panel.className = 'project-detail-window';
    panel.innerHTML = `
      <div class="crt-shade"></div>
      <div class="crt-machine">
        <div class="crt-socket">
          <div class="crt-lit"></div>
          <div class="crt-glass"><div class="crt-flash"></div></div>
        </div>
        <div class="crt-brand" aria-hidden="true">ZHUANZ</div>
        <button class="crt-exit project-detail-close" type="button" autofocus aria-label="关闭作品详情" title="关闭 (Esc)">×</button>
        <div class="crt-base" aria-hidden="true"><div class="crt-vents"></div><i></i><i></i><i></i><i></i><i></i></div>
      </div>`;
    document.body.append(panel);
    const exit = panel.querySelector('.crt-exit');
    const machine = panel.querySelector('.crt-machine');
    const glass = panel.querySelector('.crt-glass');
    const origin = location.protocol === 'file:' ? 'null' : location.origin;
    let frame, returnTo, onDismiss, closing = false;
    let animations = [];

    function clearMotion() {
      for (const animation of animations) {
        animation.onfinish = null;
        animation.cancel();
      }
      animations = [];
    }

    function finish() {
      clearMotion();
      if (!panel.open) return;
      panel.close();
      frame.remove();
      frame = null;
      closing = false;
      (returnTo || launcher).focus({preventScroll: true});
      onDismiss = null;
    }

    function transition(out) {
      const map = returnTo?.closest('.design-map');
      function play(element, frames) {
        animations.push(element.animate(frames, {
          duration: out ? 620 : 940, fill: 'both', direction: out ? 'reverse' : 'normal'
        }));
      }
      play(panel.querySelector('.crt-shade'), [{opacity:0}, {opacity:1,offset:.55}, {opacity:1}]);
      const ease='cubic-bezier(.33,0,.15,1)'
      if (map) play(map,[{transform:'scale(1)',opacity:1,easing:'cubic-bezier(.52,0,.7,.48)'},{transform:'scale(2.35)',opacity:0,offset:.55},{opacity:0,transform:'scale(2.35)'}])
      play(machine,[{opacity:0,transform:'scale(.66)',offset:0},{opacity:0,transform:'scale(.77)',offset:.28,easing:ease},{opacity:1,transform:'scale(.974)',offset:.58,easing:ease},{opacity:1,transform:'scale(1)'}])
      const reveal=[{transform:'scale(.001,.003)',opacity:0},{transform:'scale(.001,.003)',opacity:0,offset:.39,easing:ease},{transform:'scale(.98,.006)',opacity:1,offset:.57,easing:ease},{transform:'scale(1,1)',opacity:1,offset:.94},{transform:'none',opacity:1}]
      play(panel.querySelector('.crt-glass'),reveal);play(panel.querySelector('.crt-lit'),reveal)
      play(panel.querySelector('.crt-flash'),[{opacity:1},{opacity:1,offset:.57},{opacity:.12,offset:.77},{opacity:0}])
      play(exit,[{opacity:0},{opacity:0,offset:.72},{opacity:1}])
      animations.at(-1).onfinish = out ? completeDismiss : clearMotion;
    }

    function completeDismiss() {
      const callback = onDismiss;
      finish();
      callback?.();
    }

    function dismiss() {
      if (closing || !panel.open) return;
      closing = true;
      if (motionOff(reduced)) return completeDismiss();
      if (animations.length) {
        animations.at(-1).onfinish = completeDismiss;
        for (const animation of animations) animation.reverse();
      } else transition(true);
    }

    exit.onclick = dismiss;
    panel.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    window.addEventListener('message', event => {
      if (panel.open && frame && event.source === frame.contentWindow &&
          event.origin === origin && event.data === 'portfolio:close-project') dismiss();
    });

    function show(id, title, target, callback) {
      if (!id || panel.open) return;
      returnTo = target;
      onDismiss = callback;
      panel.setAttribute('aria-label', title + ' — 项目详情');
      if (renderDetail) {
        frame = document.createElement('div');
        frame.className = 'operations-detail case-scroll';
        frame.tabIndex = 0;
        frame.innerHTML = renderDetail(id);
      } else {
        frame = document.createElement('iframe');
        frame.title = title + ' — 项目详情';
        frame.src = 'project.html?project=' + encodeURIComponent(id) + '&embed=1&v=project-palette';
      }
      frame.classList.add('crt-content');
      glass.prepend(frame);
      panel.showModal();
      if (!motionOff(reduced)) transition(false);
    }
    show.reset = finish;
    return show;
  }

  window.createProjectWorkspace = ({label, root, projects, detail, esc, reduced, go, close}) => {
    const isDesign = root === 'design';
    const directoryTitle = isDesign || label.endsWith('Explorer') ? label : label + ' Explorer';
    const routeFor = id => '#' + root + '/' + encodeURIComponent(id);
    const ordered = Object.entries(projects).sort(([, a], [, b]) => Number(b.year) - Number(a.year));
    if (isDesign) ordered.sort(([a], [b]) => Number(b === 'tastoid') - Number(a === 'tastoid'));
    const dialog = document.createElement('dialog');
    dialog.className = 'design-workspace';
    dialog.dataset.workspace = root;
    dialog.setAttribute('aria-label', label + ' 工作区');
    dialog.dataset.view = 'preview';
    dialog.innerHTML = `
      <section class="design-directory design-window" aria-labelledby="${root}-directory-title">
        <header class="design-title" tabindex="0" title="拖动或使用方向键移动窗口"><span class="design-folder-icon" aria-hidden="true"></span><h2 id="${root}-directory-title">${directoryTitle}</h2></header>
        <div class="design-directory-scroll">
          <nav aria-label="项目列表">
            <ul class="design-files"></ul>
          </nav>
        </div>
        ${isDesign ? '' : '<footer class="design-count" aria-live="polite"></footer>'}
        ${resizeHandles(directoryTitle)}
      </section>
      <section class="design-viewer design-window" aria-labelledby="${root}-viewer-name">
        <header class="design-title" tabindex="0" title="拖动或使用方向键移动窗口">
          <span class="design-file-icon" aria-hidden="true"></span>
          <h2 id="${root}-viewer-name" class="design-viewer-name"></h2>
          <span class="design-compact-directory-name">${directoryTitle}</span>
          <button class="design-close" type="button" aria-label="关闭 ${label} 工作区">×</button>
        </header>
        <div class="design-views" role="group" aria-label="工作区视图">
          <button type="button" data-view-target="directory" aria-pressed="false">Directory</button>
          <button type="button" data-view-target="preview" aria-pressed="true">Preview</button>
        </div>
        <div class="design-toolbar">
          <button class="design-back" type="button" aria-label="后退">←</button>
          <button class="design-forward" type="button" aria-label="前进">→</button>
          <nav class="design-path" aria-label="路径导航"></nav>
        </div>
        <div class="design-preview-scroll" tabindex="0">
          <div class="design-art"><img class="design-preview-image" ${detail ? '' : 'data-design-cover'} alt="" decoding="async"><i class="design-scan" aria-hidden="true"></i></div>
          <div class="design-preview-info">
            <div class="design-project-copy">
              <h1 class="design-preview-title"></h1>
              <p class="design-description"></p>
              <p class="design-meta"></p>
              <ul class="design-tags" aria-label="项目关键词"></ul>
            </div>
            ${detail
              ? '<a class="design-open" data-design-route>Open Project <span aria-hidden="true">→</span></a>'
              : '<button class="design-open" type="button" aria-haspopup="dialog">Open Project <span aria-hidden="true">→</span></button>'}
          </div>
        </div>
        ${resizeHandles('Project Viewer')}
      </section>
      ${resizeHandles(label + ' 工作区')}`;
    document.querySelector('.desktop-windows').append(dialog);

    const directory = dialog.querySelector('.design-directory');
    const directoryScroll = dialog.querySelector('.design-directory-scroll');
    const previewWindow = dialog.querySelector('.design-viewer');
    const previewScroll = dialog.querySelector('.design-preview-scroll');
    const closeButton = dialog.querySelector('.design-close');
    const back = dialog.querySelector('.design-back');
    const forward = dialog.querySelector('.design-forward');
    const open = dialog.querySelector('.design-open');
    const renderDirectory = createDirectory(dialog, ordered, routeFor, esc);
    const viewer = createViewer(dialog, label, root, routeFor, detail, esc, reduced);
    const positions = new Map();
    let activeRoute, entrance = [], workspaceTitle;
    const resetWindows = enableWindowControls(dialog, directory, previewWindow, finishEntrance,
      () => entrance.some(animation => animation.pending || animation.playState === 'running'));
    function setView(view) {
      const previous = dialog.dataset.view;
      dialog.dataset.view = view;
      const position = positions.get(activeRoute);
      if (position && previous !== view && getComputedStyle(previewWindow).display === 'contents') {
        if (view === 'directory') directoryScroll.scrollTop = position.directory;
        else previewScroll.scrollTop = position.preview;
      }
      for (const button of dialog.querySelectorAll('[data-view-target]')) {
        button.setAttribute('aria-pressed', String(button.dataset.viewTarget === view));
      }
    }

    function save() {
      if (!dialog.open || !activeRoute) return;
      const position = positions.get(activeRoute) || {directory: 0, preview: 0};
      positions.set(activeRoute, {
        directory: directoryScroll.getClientRects().length ? directoryScroll.scrollTop : position.directory,
        preview: previewScroll.getClientRects().length ? previewScroll.scrollTop : position.preview
      });
    }

    function finishEntrance() {
      entrance.forEach(animation => animation.cancel());
      entrance = [];
    }

    function cancelMotion() {
      finishEntrance();
      viewer.reset();
    }

    let origin, disk, openProject, closing = false;
    function moveWindows(out) {
      finishEntrance();
      if (motionOff(reduced) || !origin?.isConnected) return;
      const source = (origin.querySelector('img') || origin).getBoundingClientRect();
      if (!source.width || source.bottom <= 0 || source.top >= innerHeight) return;
      const compact = getComputedStyle(previewWindow).display === 'contents';
      const panels = compact ? [dialog] : dialog.matches(':modal')
        ? [previewWindow, directory] : [directory, previewWindow];
      if (out) panels.reverse();
      panels.forEach((panel, index) => {
        const frames = travelFrames(panel, source);
        entrance.push(panel.animate(out ? frames.reverse() : frames, {
          duration: out ? 210 : 390, delay: index * (out ? 32 : 65),
          fill: out ? 'forwards' : 'backwards',
          easing: out ? 'cubic-bezier(.5,0,.8,.45)' : 'cubic-bezier(.18,.8,.24,1)'
        }));
      });
    }

    function dismiss() {
      if (disk) { disk.eject(); return; }
      if (closing) return;
      moveWindows(true);
      if (!entrance.length) { close(origin); return; }
      closing = true;
      const last = entrance.at(-1);
      last.finished.then(() => {
        if (closing && dialog.open) close(origin);
      }, () => { closing = false; });
    }

    function render(route, {trigger, fromGallery, canBack, canForward}) {
      if (closing) { closing = false; finishEntrance(); }
      if (dialog.open && (disk ? fromGallery : dialog.matches(':modal') !== fromGallery)) {
        disk?.dispose();
        disk = null;
        cancelMotion();
        resetWindows();
        dialog.close();
      }
      const [id, project] = ordered.find(([key]) => key === route.id) || ordered[0];
      const wasOpen = dialog.open;
      const key = routeFor(id) + (route.detail ? '?view=detail' : '');
      const restored = positions.get(key);
      const newRoute = activeRoute !== key;
      activeRoute = key;
      back.disabled = !canBack;
      forward.disabled = !canForward;
      renderDirectory(id);
      if (newRoute) openProject.reset();
      viewer.render(id, project, wasOpen);
      if (!wasOpen) {
        setView('preview');
        origin = trigger;
        if (!fromGallery && trigger?.dataset.page === label) {
          disk = window.startWorkspaceDisk?.(dialog, trigger, () => close(origin), openProject);
        }
        if (!disk) {
          if (fromGallery) dialog.showModal();
          else dialog.show();
          moveWindows(false);
        }
        (dialog.querySelector('.map-enter') || closeButton).focus({preventScroll: true});
      }
      if (newRoute || !wasOpen) {
        if (!wasOpen) directoryScroll.scrollTop = restored?.directory || 0;
        previewScroll.scrollTop = restored?.preview || 0;
      }
      if (route.detail && detail) {
        openProject(id, project.title, open, () => go(routeFor(id)));
      }
      workspaceTitle = project.title + ' — ' + label + ' Archive';
    }

    dialog.addEventListener('click', event => {
      const routeLink = event.target.closest('[data-design-route]');
      if (!routeLink || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const directoryView = routeLink.hasAttribute('data-directory');
      const keyboardFocus = routeLink === document.activeElement;
      go(routeLink.hash);
      setView(directoryView ? 'directory' : 'preview');
      if (keyboardFocus && !routeLink.getClientRects().length) {
        const mode = directoryView ? 'directory' : 'preview';
        const tab = dialog.querySelector(`[data-view-target="${mode}"]`);
        if (tab.getClientRects().length) tab.focus({preventScroll: true});
        else previewScroll.focus({preventScroll: true});
      }
    });

    dialog.querySelectorAll('[data-view-target]').forEach(button => {
      button.onclick = () => {
        save();
        setView(button.dataset.viewTarget);
      };
    });
    closeButton.onclick = dismiss;
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    back.onclick = () => { setView('preview'); history.back(); };
    forward.onclick = () => { setView('preview'); history.forward(); };
    dialog.addEventListener('pointerdown', () => window.raiseDesktopWindow(dialog));
    dialog.addEventListener('focusin', () => window.raiseDesktopWindow(dialog));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    });
    openProject = createProjectWindow(open, reduced, detail && (id => detail(projects[id])));
    if (!detail) {
      open.addEventListener('click', () => openProject(open.dataset.project, open.dataset.title));
    }
    reduced.addEventListener('change', () => {
      if (reduced.matches) cancelMotion();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) cancelMotion();
    });

    return {
      get title() { return workspaceTitle; },
      raise() { window.raiseDesktopWindow(dialog); },
      save,
      render,
      hide() {
        openProject.reset();
        if (!dialog.open) return;
        disk?.dispose();
        disk = null;
        closing = false;
        cancelMotion();
        resetWindows();
        dialog.close();
      }
    };
  };
})();
