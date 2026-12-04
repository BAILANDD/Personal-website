(() => {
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
    const detailPane = dialog.querySelector('.operations-detail');
    const detailBack = dialog.querySelector('.operations-preview-link');
    const detailContent = dialog.querySelector('.operations-detail-content');
    let selectedId, detailId, transition, copyTransition;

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
        if (root === 'design' && previous) {
          copyTransition?.cancel();
          copyTransition = info.animate([{opacity: .5, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
            {duration: 180, easing: 'ease-out'});
        }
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
    const offsets = new Map();
    const sized = new Set();
    const isCompact = () => getComputedStyle(viewer).display === 'contents';
    let dragging;
    let compact;

    function place(panel, rect) {
      const area = dialog.parentElement.getBoundingClientRect();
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

      const area = dialog.parentElement.getBoundingClientRect();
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
      const area = dialog.parentElement.getBoundingClientRect();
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

  function enableProjectWindowControls(panel) {
    const title = panel.querySelector('.design-title');
    const grip = panel.querySelector('.design-grip');
    let drag;

    function place(bounds) {
      panel.classList.add('project-detail-positioned');
      for (const [property, value] of Object.entries(bounds)) panel.style[property] = value + 'px';
    }

    function adjust(rect, dx, dy, edge) {
      const area = viewport();
      if (edge) {
        place(resizedBounds(rect, dx, dy, edge, area, Math.min(area.width, 280), Math.min(area.height, 220)));
        return;
      }
      const width = Math.min(rect.width, area.width);
      const height = Math.min(rect.height, area.height);
      place({width, height, left: clamp(rect.left + dx, 0, area.width - width),
        top: clamp(rect.top + dy, 0, area.height - height)});
    }

    panel.addEventListener('pointerdown', event => {
      const handle = event.target.closest('[data-resize], .design-title');
      if (!handle || !event.isPrimary || event.button !== 0 || drag) return;
      if (handle === title && event.target.closest('button')) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY,
        edge: handle.dataset.resize, rect: panel.getBoundingClientRect()};
      panel.classList.toggle('design-dragging', handle === title);
    });
    panel.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      adjust(drag.rect, event.clientX - drag.x, event.clientY - drag.y, drag.edge);
    });

    function stopDrag() {
      drag = null;
      panel.classList.remove('design-dragging');
    }
    panel.addEventListener('lostpointercapture', event => {
      if (drag?.id === event.pointerId) stopDrag();
    });
    panel.addEventListener('keydown', event => {
      if (event.target !== title && event.target !== grip) return;
      const direction = arrowDirections[event.key];
      if (!direction) return;
      event.preventDefault();
      const step = event.shiftKey ? 30 : 8;
      adjust(panel.getBoundingClientRect(), direction[0] * step, direction[1] * step, event.target.dataset.resize);
    });

    window.addEventListener('resize', () => {
      if (!panel.open || !panel.classList.contains('project-detail-positioned')) return;
      stopDrag();
      adjust(panel.getBoundingClientRect(), 0, 0);
    });

    panel.addEventListener('close', () => {
      stopDrag();
      panel.classList.remove('project-detail-positioned');
      for (const property of ['left', 'top', 'width', 'height']) panel.style.removeProperty(property);
    });
  }

  function createProjectWindow(launcher) {
    const panel = document.createElement('dialog');
    panel.className = 'project-detail-window';
    panel.setAttribute('aria-labelledby', 'project-detail-window-title');
    panel.innerHTML = `
      <header class="design-title" tabindex="0" title="拖动或使用方向键移动窗口">
        <span class="design-file-icon" aria-hidden="true"></span>
        <h2 id="project-detail-window-title"></h2>
        <form method="dialog"><button class="project-detail-close" type="submit" aria-label="关闭项目" autofocus>×</button></form>
      </header>
      ${resizeHandles('项目详情')}`;
    document.body.append(panel);
    enableProjectWindowControls(panel);
    const origin = location.protocol === 'file:' ? 'null' : location.origin;
    let frame;

    window.addEventListener('message', event => {
      if (panel.open && frame && event.source === frame.contentWindow &&
          event.origin === origin && event.data === 'portfolio:close-project') panel.close();
    });
    panel.addEventListener('close', () => {
      frame?.remove();
      frame = null;
      launcher.focus({preventScroll: true});
    });

    return (id, title) => {
      if (!id || panel.open) return;
      panel.querySelector('h2').textContent = title;
      frame = document.createElement('iframe');
      frame.title = title + ' — 项目详情';
      frame.src = 'project.html?project=' + encodeURIComponent(id) + '&embed=1&v=project-width';
      panel.append(frame);
      panel.showModal();
    };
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
          <div class="design-art"><img class="design-preview-image" ${detail ? '' : 'data-design-cover'} alt="" decoding="async"></div>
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
          ${detail ? `<div class="operations-detail" hidden>
            <a class="operations-preview-link design-open" data-design-route>← 返回预览</a>
            <div class="operations-detail-content"></div>
          </div>` : ''}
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

    function reveal(trigger) {
      if (!trigger || reduced.matches) return;
      const source = trigger.getBoundingClientRect();
      const compact = getComputedStyle(previewWindow).display === 'contents';
      const main = compact ? dialog : previewWindow;
      const rect = main.getBoundingClientRect();
      if (!source.width || !rect.width) return;
      if (isDesign) {
        const panels = compact ? [main] : [directory, main];
        panels.forEach((panel, index) => entrance.push(panel.animate([
          {opacity: 0, transform: 'translateY(12px) scale(.975)'},
          {opacity: 1, transform: 'none'}
        ], {duration: 245, delay: index * 85, fill: 'backwards', easing: 'cubic-bezier(.2,.78,.24,1)'})));
        return;
      }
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
      const [id, project] = ordered.find(([key]) => key === route.id) || ordered[0];
      const wasOpen = dialog.open;
      const key = routeFor(id) + (route.detail ? '?view=detail' : '');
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
    if (!detail) {
      const openProject = createProjectWindow(open);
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
        if (!dialog.open) return;
        cancelMotion();
        resetWindows();
        dialog.close();
      }
    };
  };
})();
