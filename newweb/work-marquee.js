(() => {
  const marquee = document.querySelector('.work-marquee');
  const projects = window.PORTFOLIO_PROJECTS;
  const lanes = [
    ['tastoid', 'laststop'],
    ['lillit', 'corallo'],
    ['scomparsa', 'suicidio'],
    ['mengyouji', 'tastoid']
  ];
  const symbols = ['✳', '→', '◇', '✦'];
  const rows = marquee.querySelector('.work-marquee-rows');

  lanes.forEach((ids, i) => {
    const row = document.createElement('div');
    row.className = 'work-marquee-row';
    row.style.setProperty('--marquee-duration', [36, 43, 49, 40][i] + 's');
    const track = document.createElement('div');
    track.className = 'work-marquee-track';
    const group = document.createElement('div');
    group.className = 'work-marquee-group';
    for (const id of ids) {
      const project = projects[id];
      if (!project) continue;
      const link = document.createElement('a');
      link.className = 'work-marquee-item';
      link.href = '#design/' + encodeURIComponent(id);
      link.dataset.project = id;
      const separator = document.createElement('span');
      separator.setAttribute('aria-hidden', 'true');
      separator.textContent = symbols[i];
      const title = document.createElement('span');
      title.textContent = project.title;
      const cover = document.createElement('img');
      cover.src = project.thumbnail || project.hero.src;
      cover.alt = '';
      cover.loading = 'lazy';
      cover.decoding = 'async';
      link.append(separator, title, cover);
      group.append(link);
    }
    if (!group.childElementCount) return;
    // Both groups have identical widths; moving exactly one group creates the seam.
    const copy = group.cloneNode(true);
    copy.dataset.copy = '';
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
    track.append(group, copy);
    row.append(track);
    rows.append(row);
  });

  marquee.hidden = !rows.childElementCount;
  rows.addEventListener('click', event => {
    const link = event.target.closest('a[data-project]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !window.openExplorer) return;
    event.preventDefault();
    window.scrollTo({top: 0, behavior: 'instant'});
    window.openExplorer('Design', link.dataset.project);
  });
})();
