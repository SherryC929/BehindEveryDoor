// Occupation content is data; this controller owns only rendering and navigation.
export function setupPanelPagination(panel, pages, archiveUrl) {
  const content = panel.querySelector('.exhibit-pages');
  const navigation = panel.querySelector('.exhibit-pagination');
  const doc = panel.ownerDocument;
  const element = (tag, className, text) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const sections = pages.map((page, index) => {
    const section = element('section', 'exhibit-page');
    section.id = `occupation-page-${index + 1}`;
    const heading = element('h3', 'page-heading');
    heading.append(element('span', 'section-number', String(index + 1).padStart(2, '0')), element('span', '', page.heading));
    heading.id = `${section.id}-heading`;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading);
    if (page.photo) {
      const figure = element('figure', 'archive-photo');
      const image = element('img');
      image.loading = 'lazy'; image.fetchPriority = 'low'; image.decoding = 'async';
      image.src = page.photoUrl || archiveUrl;
      image.alt = page.photoAlt || 'A lamplighter tending a glowing gas street lamp at dusk';
      image.width = 1200;
      image.height = 630;
      figure.append(image);
      section.append(figure);
    }
    for (const group of page.groups || []) {
      const narrative = element('div', `reality-section ${group.tone}`);
      narrative.append(element('h4', 'reality-heading', group.heading), element('p', 'character-copy', group.paragraph));
      section.append(narrative);
    }
    if (page.paragraph) section.append(element('p', 'character-copy', page.paragraph));
    if (page.detail) {
      const detail = element('div', 'featured-detail');
      detail.append(element('p', 'featured-time', page.detail.title), element('p', 'character-copy', page.detail.paragraph));
      section.append(detail);
    }
    const sources = element('nav', 'exhibit-sources');
    sources.setAttribute('aria-label', `${page.heading}: sources and further reading`);
    for (const source of page.sources) {
      if (sources.children.length) {
        const separator = element('span', '', ' \u00b7 ');
        separator.setAttribute('aria-hidden', 'true');
        sources.append(separator);
      }
      const link = element('a', '', source.label);
      link.href = source.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      sources.append(link);
    }
    section.append(sources);
    return section;
  });
  content.replaceChildren(...sections);
  content.setAttribute('aria-label', 'Occupation page content');
  const previous = element('button', 'page-arrow', '←');
  const next = element('button', 'page-arrow', '→');
  previous.setAttribute('aria-label', 'Previous page');
  next.setAttribute('aria-label', 'Next page');
  const dots = pages.map((page, index) => {
    const dot = element('button', 'page-dot');
    dot.setAttribute('aria-label', page.heading);
    dot.setAttribute('aria-controls', sections[index].id);
    dot.addEventListener('click', () => show(index));
    return dot;
  });
  for (const button of [previous, ...dots, next]) button.type = 'button';
  navigation.replaceChildren(previous, ...dots, next);
  let active = 0;
  function show(index) {
    active = Math.max(0, Math.min(pages.length - 1, index));
    sections.forEach((section, i) => {
      section.hidden = i !== active;
      section.inert = i !== active;
      dots[i].setAttribute('aria-current', i === active ? 'page' : 'false');
    });
    previous.disabled = active === 0;
    next.disabled = active === pages.length - 1;
  }
  previous.addEventListener('click', () => show(active - 1));
  next.addEventListener('click', () => show(active + 1));
  // aria-hidden changes at the START of closing. Wait for GSAP autoAlpha to
  // set visibility:hidden at the END so content never switches during the fade.
  const visibility = new MutationObserver(() => {
    if (panel.style.visibility === 'hidden' && active !== 0) show(0);
  });
  visibility.observe(panel, { attributes: true, attributeFilter: ['style'] });
  show(0);
  // Measure the existing 110px-photo layout first. Spend only its unused space
  // on taller photos, keeping the same card height and a shared photo height.
  let measuredWidth = -1;
  function fitPhotos() {
    if (content.clientWidth === measuredWidth) return;
    measuredWidth = content.clientWidth;
    const photos = sections.filter((section, index) => pages[index].photo);
    for (const section of photos) section.querySelector('img').style.height = '110px';
    const heights = photos.map(section => {
      const image = section.querySelector('img');
      const sources = section.querySelector('.exhibit-sources');
      const spare = Math.max(0, section.clientHeight - sources.offsetTop - sources.offsetHeight);
      return Math.max(110, Math.min(image.clientWidth / 2, 110 + spare - 2));
    });
    const height = Math.min(...heights);
    for (const section of photos) section.querySelector('img').style.height = `${height}px`;
  }
  const resize = new ResizeObserver(fitPhotos);
  resize.observe(content);
  return { show, destroy: () => { visibility.disconnect(); resize.disconnect(); } };
}
