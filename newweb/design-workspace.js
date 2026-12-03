(() => {
  function createDirectory(dialog, projects, routeFor, esc) {
    const list = dialog.querySelector('.design-files');
    const count = dialog.querySelector('.design-count');
    list.innerHTML = projects.map(([id, project]) => `<li><a href="${routeFor(id)}" data-design-route data-project="${esc(id)}">
      <span class="design-file-icon" aria-hidden="true"></span><span>${esc(project.title)}</span></a></li>`).join('');
    count.textContent = projects.length + (projects.length === 1 ? ' project' : ' projects');

    list.addEventListener('keydown', event => {
      const links = Array.from(list.querySelectorAll('a'));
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
      for (const link of list.querySelectorAll('a')) {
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
    const detailPane = dialog.querySelector('.operations-detail');
    const detailBack = dialog.querySelector('.operations-preview-link');
    const detailContent = dialog.querySelector('.operations-detail-content');
    let selectedId, detailId, transition;

    function paint(project, source, alt) {
      const intro = project.sections?.[0]?.copy || project.copy?.overview || '';
      art.hidden = !source;
      if (source) image.src = source;
      else image.removeAttribute('src');
      image.alt = alt;
      title.textContent = project.title;
      description.textContent = intro.match(/^.+?[。！？]/)?.[0] || project.subtitle;
      metadata.textContent = project.type ? project.type + ' · ' + project.year : (project.credit || '');
      metadata.hidden = !metadata.textContent;
      const keywords = ['TouchDesigner', '实时视觉', '数字媒介', '3D 建模', '数字绘制', '图像合成',
        '二手交易', '育儿', '梦境', '视觉叙事', '插画', 'Shader', '生成影像', 'AI 生成', '地铁', '角色 IP', '包装设计'];
      tags.innerHTML = keywords.filter(tag => intro.includes(tag)).slice(0, 3)
        .map(tag => `<li>${tag}</li>`).join('');
    }

    return {
      render(id, project, animate, showDetail) {
        if (detail) {
          detailPane.hidden = !showDetail;
          info.hidden = showDetail;
          art.hidden = showDetail || !project.cover;
          if (showDetail && detailId !== id) {
            detailId = id;
            detailBack.href = routeFor(id);
            detailContent.innerHTML = detail(project);
          }
        }
        const captionText = project.title + ' — Project Viewer';
        if (caption.textContent !== captionText) caption.textContent = captionText;
        if (id === selectedId) return;
        path.innerHTML = `<a href="#${root}" data-design-route data-directory>${label}</a>
          <span aria-hidden="true">/</span><a class="design-path-project" href="${routeFor(id)}" data-design-route
            aria-current="page" title="${esc(project.title)}">${esc(project.title)}</a>`;
        open.href = detail ? routeFor(id) + '?view=detail' : 'project.html?project=' + encodeURIComponent(id);

        const source = project.thumbnail || project.hero?.src || project.cover;
        const alt = project.thumbnail && project.thumbnail === project.hero?.src ? project.hero.alt : project.title;
        const outgoing = art.querySelector('.design-previous-cover');
        const readyCover = image.complete && image.naturalWidth ? image : outgoing;
        const previous = animate && !reduced.matches && selectedId ? readyCover?.cloneNode() : null;
        transition?.cancel();
        outgoing?.remove();

        if (previous) {
          previous.classList.add('design-previous-cover');
          previous.removeAttribute('data-design-cover');
          previous.alt = '';
          previous.setAttribute('aria-hidden', 'true');
          art.append(previous);
        }
        selectedId = id;
        paint(project, source, alt);
        if (showDetail) art.hidden = true;
        if (previous) {
          const reveal = () => {
            if (!previous.isConnected) return;
            transition = previous.animate([{opacity: 1}, {opacity: 0}], {
              duration: 255, easing: 'ease-out'
            });
            transition.onfinish = () => previous.remove();
          };
          image.decode().then(reveal, reveal);
        }
        body.scrollTop = 0;
      },
      reset() {
        transition?.cancel();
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

  function enableWindowControls(dialog, directory, viewer, finishEntrance, isEntering) {
    const windows = [directory, viewer];
    const offsets = new Map();
    const sized = new Set();
    const isCompact = () => getComputedStyle(viewer).display === 'contents';
    const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
    const viewport = () => ({
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight
    });
    let dragging;
    let compact;

    function place(panel, rect) {
      const area = viewport();
      const top = clamp(rect.top, 0, area.height - rect.height);
      const left = clamp(rect.left, 0, area.width - rect.width);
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

      const area = viewport();
      const minWidth = Math.min(area.width, panel === directory ? 175 : panel === viewer ? 340 : 285);
      const minHeight = Math.min(area.height, panel === directory ? 200 : 275);
      const top = edge.includes('n') ? clamp(rect.top + dy, 0, rect.bottom - minHeight) : rect.top;
      const bottom = edge.includes('s') ? clamp(rect.bottom + dy, rect.top + minHeight, area.height) : rect.bottom;
      const left = edge.includes('w') ? clamp(rect.left + dx, 0, rect.right - minWidth) : rect.left;
      const right = edge.includes('e') ? clamp(rect.right + dx, rect.left + minWidth, area.width) : rect.right;
      const width = right - left, height = bottom - top;
      size(panel, width, height);
      place(panel, {left, top, width, height});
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
        const direction = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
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
      const area = viewport();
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

  window.createProjectWorkspace = ({label, root, projects, detail, esc, reduced, go, close}) => {
    const routeFor = id => '#' + root + '/' + encodeURIComponent(id);
    const ordered = Object.entries(projects).sort(([, a], [, b]) => Number(b.year) - Number(a.year));
    const dialog = document.createElement('dialog');
    dialog.className = 'design-workspace';
    dialog.setAttribute('aria-label', label + ' 工作区');
    dialog.dataset.view = 'preview';
    dialog.innerHTML = `
      <section class="design-directory design-window" aria-labelledby="${root}-directory-title">
        <header class="design-title" tabindex="0" title="拖动或使用方向键移动窗口"><span class="design-folder-icon" aria-hidden="true"></span><h2 id="${root}-directory-title">${label} Explorer</h2></header>
        <div class="design-directory-scroll">
          <nav aria-label="项目列表"><ul class="design-files"></ul></nav>
        </div>
        <footer class="design-count" aria-live="polite"></footer>
        ${resizeHandles(label + ' Explorer')}
      </section>
      <section class="design-viewer design-window" aria-labelledby="${root}-viewer-name">
        <header class="design-title" tabindex="0" title="拖动或使用方向键移动窗口">
          <span class="design-file-icon" aria-hidden="true"></span>
          <h2 id="${root}-viewer-name" class="design-viewer-name"></h2>
          <span class="design-compact-directory-name">${label} Explorer</span>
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
          <div class="design-art"><img class="design-preview-image" ${detail ? '' : 'data-design-cover'} alt="" decoding="async"></div>
          <div class="design-preview-info">
            <div class="design-project-copy">
              <h1 class="design-preview-title"></h1>
              <p class="design-description"></p>
              <p class="design-meta"></p>
              <ul class="design-tags" aria-label="项目关键词"></ul>
            </div>
            <a class="design-open" ${detail ? 'data-design-route' : ''}>Open Project <span aria-hidden="true">→</span></a>
          </div>
          ${detail ? `<div class="operations-detail" hidden>
            <a class="operations-preview-link design-open" data-design-route>← 返回预览</a>
            <div class="operations-detail-content"></div>
          </div>` : ''}
        </div>
        ${resizeHandles('Project Viewer')}
      </section>
      ${resizeHandles(label + ' 工作区')}`;
    document.body.append(dialog);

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
    const returnKey = 'portfolio:' + root + '-return';
    let activeRoute, entrance = [], outbound, workspaceTitle;
    const resetWindows = enableWindowControls(dialog, directory, previewWindow, finishEntrance,
      () => entrance.some(animation => animation.pending || animation.playState === 'running'));
    let returning;
    try {
      returning = JSON.parse(sessionStorage.getItem(returnKey));
    } catch {
      // The URL still carries the selection in browsers that block session storage.
    }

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
      outbound?.cancel();
      outbound = null;
      viewer.reset();
    }

    function reveal(trigger) {
      if (!trigger || reduced.matches) return;
      const source = trigger.getBoundingClientRect();
      const compact = getComputedStyle(previewWindow).display === 'contents';
      const main = compact ? dialog : previewWindow;
      const rect = main.getBoundingClientRect();
      if (!source.width || !rect.width) return;
      entrance.push(main.animate([
        {opacity: .4, transform: `translate(${source.left - rect.left}px,${source.top - rect.top}px) scale(${source.width / rect.width},${source.height / rect.height})`},
        {opacity: 1, transform: 'none'}
      ], {duration: 600, easing: 'cubic-bezier(.2,.78,.24,1)'}));
      if (!compact) entrance.push(directory.animate([
        {opacity: 0, transform: 'translate(-18px,9px) scale(.98)'},
        {opacity: 1, transform: 'none'}
      ], {duration: 480, delay: 180, fill: 'backwards', easing: 'cubic-bezier(.2,.78,.24,1)'}));
    }

    function render(route, {trigger, canBack, canForward}) {
      outbound?.cancel();
      outbound = null;
      const [id, project] = ordered.find(([key]) => key === route.id) || ordered[0];
      const wasOpen = dialog.open;
      const key = routeFor(id) + (route.detail ? '?view=detail' : '');
      if (returning?.route?.split('?')[0] === key) {
        positions.set(key, returning.position);
        returning = null;
        try { sessionStorage.removeItem(returnKey); } catch {}
      }
      const restored = positions.get(key);
      const newRoute = activeRoute !== key;
      activeRoute = key;
      back.disabled = !canBack;
      forward.disabled = !canForward;
      renderDirectory(id);
      viewer.render(id, project, wasOpen, route.detail);
      if (!wasOpen) {
        setView('preview');
        dialog.show();
        closeButton.focus({preventScroll: true});
        reveal(trigger);
      }
      if (newRoute || !wasOpen) {
        if (!wasOpen) directoryScroll.scrollTop = restored?.directory || 0;
        previewScroll.scrollTop = restored?.preview || 0;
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
    closeButton.onclick = close;
    back.onclick = () => { setView('preview'); history.back(); };
    forward.onclick = () => { setView('preview'); history.forward(); };
    dialog.addEventListener('pointerdown', () => window.raiseDesktopWindow(dialog));
    dialog.addEventListener('focusin', () => window.raiseDesktopWindow(dialog));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    });
    if (!detail) open.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      save();
      try {
        sessionStorage.setItem(returnKey, JSON.stringify({route: activeRoute, position: positions.get(activeRoute)}));
      } catch {}
      if (reduced.matches || window.hasDesignPageTransition()) return;
      event.preventDefault();
      if (outbound) return;
      const href = open.href;
      outbound = dialog.querySelector('.design-art').animate([
        {transform: 'none', opacity: 1},
        {transform: 'scale(1.025)', opacity: .72}
      ], {duration: 170, easing: 'ease-in', fill: 'forwards'});
      outbound.onfinish = () => { location.href = href; };
    });
    reduced.addEventListener('change', () => {
      if (!reduced.matches) return;
      if (outbound) location.href = open.href;
      cancelMotion();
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
        if (!dialog.open) return;
        cancelMotion();
        resetWindows();
        dialog.close();
      }
    };
  };
})();
