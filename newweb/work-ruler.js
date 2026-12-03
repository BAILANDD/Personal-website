(() => {
  const content = document.querySelector('.work-sections');
  const ruler = document.querySelector('.work-ruler');
  if (!content || !ruler || document.documentElement.classList.contains('photo-portal-preview')) return;

  const track = ruler.querySelector('.work-ruler-track');
  const ticks = ruler.querySelector('.work-ruler-ticks');
  const marks = ruler.querySelector('.work-ruler-marks');
  const cursorLabel = ruler.querySelector('.work-ruler-cursor span');
  const input = ruler.querySelector('input');
  const links = ruler.querySelector('.work-ruler-links');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let sections = [], maxScroll = 0, active = null, frame = 0;

  const offset = element => element.getBoundingClientRect().top + window.scrollY;
  const percent = position => maxScroll ? 100 * position / maxScroll : 0;

  // A magnified scale passes behind the position indicator as the page scrolls.
  const scale = 7.4;
  for (let value = 0; value <= 100; value += 1) {
    const tick = document.createElement('i');
    tick.style.top = value * scale + '%';
    if (value % 5 === 0) {
      tick.className = 'major';
      tick.textContent = String(value).padStart(2, '0');
    }
    ticks.append(tick);
  }

  function collectSections() {
    sections = [...content.querySelectorAll('[data-ruler-section][id]')].map(element => {
      const heading = document.getElementById(element.getAttribute('aria-labelledby'));
      const title = heading?.textContent.trim() || element.dataset.rulerSection || element.id;
      const link = document.createElement('a');
      link.href = '#' + encodeURIComponent(element.id);
      link.textContent = title;
      const mark = document.createElement('i');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.scrollTo({top: offset(element), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
      });
      return {element, title, link, mark, start: 0};
    });
    links.replaceChildren(...sections.map(section => section.link));
    marks.replaceChildren(...sections.map(section => section.mark));
    active = null;
    measure();
  }

  function measure() {
    maxScroll = Math.max(0, document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight);
    ruler.hidden = !sections.length || maxScroll === 0;
    for (const section of sections) {
      section.start = offset(section.element);
      section.mark.style.top = Math.min(100, percent(section.start)) + '%';
    }
    schedule();
  }

  function update() {
    frame = 0;
    if (ruler.hidden) return;
    const scroll = Math.min(maxScroll, Math.max(0, window.scrollY));
    const progress = percent(scroll);
    const value = Math.round(progress);
    track.style.setProperty('--progress', progress + '%');
    ticks.style.transform = `translateY(${progress * (1 - scale)}%)`;
    track.classList.toggle('near-end', progress > 96);
    cursorLabel.textContent = String(value).padStart(3, '0') + '%';
    input.value = Math.round(progress * 10);

    const arrivalLine = window.innerHeight * .18;
    const entryPoint = section => Math.min(maxScroll, Math.max(0, section.start - arrivalLine));
    const next = sections.findLast(section => entryPoint(section) <= scroll + 1) || sections[0];
    if (next !== active) {
      active = next;
      for (const section of sections) {
        section.mark.classList.toggle('is-current', section === active);
        if (section === active) section.link.setAttribute('aria-current', 'location');
        else section.link.removeAttribute('aria-current');
      }
    }
    const activeIndex = sections.indexOf(active);
    const trackHeight = track.clientHeight;
    const compact = track.clientWidth < 35;
    const gap = compact ? 24 : 37;
    const edge = compact ? 18 : 26;
    sections.forEach((section, index) => {
      section.link.classList.toggle('is-visited', index < activeIndex);
      const top = edge + index * gap;
      const bottom = trackHeight - edge - (sections.length - 1 - index) * gap;
      let y = index <= activeIndex ? top : bottom;
      let tilt = 0;
      if (index === activeIndex + 1 && !reducedMotion.matches) {
        const distance = Math.max(0, entryPoint(section) - scroll);
        const approach = Math.min(window.innerHeight * .65, entryPoint(section) - entryPoint(active));
        const t = approach > 0 ? Math.max(0, 1 - distance / approach) : 0;
        const eased = t * t * (3 - 2 * t);
        y = bottom + (top - bottom) * eased;
        tilt = Math.sin(Math.PI * t) * 48;
      }
      section.link.style.setProperty('--chapter-y', y + 'px');
      section.link.style.setProperty('--chapter-tilt', tilt + 'deg');
    });
    input.setAttribute('aria-valuetext', value + '% · ' + active.title);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  input.addEventListener('input', () => {
    window.scrollTo({top: maxScroll * input.valueAsNumber / 1000, behavior: 'instant'});
  });
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', measure);
  new ResizeObserver(measure).observe(content);
  new MutationObserver(collectSections).observe(content, {childList: true});
  collectSections();
})();
