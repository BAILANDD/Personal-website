(() => {
  const finale = document.querySelector('.oc-finale');
  const pose = finale.querySelector('img');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    pose.decode().then(() => finale.classList.add('is-playing'), () => {});
  }, {threshold: .4});
  observer.observe(finale);

  const board = document.querySelector('.work-collage-board');
  const project = window.PORTFOLIO_PROJECTS.tastoid;
  if (!project) return;

  for (const name of ['CRISP', 'MELLO', 'SCOVI', 'ZINGO']) {
    const character = name.toLowerCase();
    const link = document.createElement('a');
    link.className = 'work-collage-card';
    link.dataset.collageGroup = 'image';
    link.dataset.project = 'tastoid';
    link.dataset.character = character;
    link.href = '#design/tastoid';
    link.setAttribute('aria-label', name + ' — 查看 TASTOID');
    const title = document.createElement('span');
    title.textContent = name;
    const year = document.createElement('em');
    year.textContent = project.title + ' / ' + project.year;
    const image = document.createElement('img');
    image.src = 'assets/collage/tastoid-' + character + '.webp';
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    link.append(title, year, image);
    board.append(link);
  }

  board.addEventListener('click', event => {
    const item = event.target.closest('a');
    if (!item || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (item.dataset.project && window.openExplorer) {
      event.preventDefault();
      window.scrollTo({top: 0, behavior: 'instant'});
      window.openExplorer('Design', item.dataset.project);
    }
  });
})();
