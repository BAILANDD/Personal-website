(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  window.hasDesignPageTransition = () => /^https?:$/.test(location.protocol) &&
    'PageSwapEvent' in window && 'PageRevealEvent' in window;

  function role(url) {
    if (!url) return null;
    const page = new URL(url);
    if (page.pathname.endsWith('/project.html')) return 'detail';
    if ((page.pathname.endsWith('/index.html') || page.pathname.endsWith('/')) &&
        /^#design(?:[/?]|$)/.test(page.hash)) return 'preview';
    return null;
  }

  function share(transition, from, to) {
    if (!transition) return;
    const start = role(from), end = role(to);
    const image = document.querySelector('[data-design-cover]');
    if (reduced.matches || !start || !end || start === end || !image?.getClientRects().length) {
      transition.skipTransition();
      return;
    }
    image.style.viewTransitionName = 'design-project-cover';
    const clear = () => image.style.removeProperty('view-transition-name');
    transition.finished.then(clear, clear);
  }

  window.addEventListener('pageswap', event => {
    share(event.viewTransition, location.href, event.activation?.entry.url);
  });
  window.addEventListener('pagereveal', event => {
    share(event.viewTransition, window.navigation?.activation?.from?.url, location.href);
  });
})();
