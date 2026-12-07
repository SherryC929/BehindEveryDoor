const clamp = value => Math.max(0, Math.min(1, value));

export function setupPanelEffects(panel) {
  const surface = panel.querySelector('.panel-surface');
  const content = surface.querySelector('.introduction-content');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const current = { x: 50, y: 50, rx: 0, ry: 0, light: 0 };
  const target = { ...current };
  let bounds;
  let scrollTop = 0;
  let frame = 0;
  let previousTime = 0;
  let inside = false;
  let lastPointer;
  // Actual mouse events are authoritative, even when device media queries
  // describe a coarse primary input (for example, a hybrid or embedded browser).
  const enabled = () => !reduced.matches && panel.getAttribute('aria-hidden') !== 'true';

  function paint() {
    surface.style.setProperty('--pointer-x', `${current.x}%`);
    surface.style.setProperty('--pointer-y', `${current.y}%`);
    surface.style.setProperty('--light-y', `${(bounds?.height || 0) * current.y / 100 + scrollTop}px`);
    surface.style.setProperty('--tilt-x', `${current.rx}deg`);
    surface.style.setProperty('--tilt-y', `${current.ry}deg`);
    surface.style.setProperty('--light-opacity', String(current.light));
    surface.style.setProperty('--shadow-x', `${-current.ry * 0.65}px`);
    surface.style.setProperty('--shadow-y', `${10 + current.rx * 0.45}px`);
  }

  function animate(time) {
    frame = 0;
    const blend = 1 - Math.exp(-Math.min(time - previousTime || 16, 64) / 85);
    previousTime = time;
    let remaining = false;
    for (const key of Object.keys(current)) {
      current[key] += (target[key] - current[key]) * blend;
      if (Math.abs(target[key] - current[key]) < 0.002) current[key] = target[key];
      else remaining = true;
    }
    paint();
    if (remaining) frame = window.requestAnimationFrame(animate);
  }

  function schedule() {
    if (!frame) {
      previousTime = 0;
      frame = window.requestAnimationFrame(animate);
    }
  }

  function reset(immediate = false) {
    inside = false;
    lastPointer = null;
    Object.assign(target, { x: 50, y: 50, rx: 0, ry: 0, light: 0 });
    if (immediate) {
      window.cancelAnimationFrame(frame);
      frame = 0;
      Object.assign(current, target);
      paint();
    } else schedule();
  }

  function measure() {
    // Measure the UNTILTED outer panel only on entry/layout/scroll changes.
    // Never measure the rotating surface or read layout on each pointer move.
    bounds = panel.getBoundingClientRect();
    scrollTop = surface.scrollTop;
    // Use content dimensions, not scrollHeight (which includes this overlay).
    surface.style.setProperty('--surface-height', `${content.offsetTop + content.offsetHeight}px`);
    paint();
  }

  function aim(event) {
    if (!bounds?.width || !bounds?.height) return;
    const x = clamp((event.clientX - bounds.left) / bounds.width);
    const y = clamp((event.clientY - bounds.top) / bounds.height);
    Object.assign(target, { x: x * 100, y: y * 100, rx: (0.5 - y) * 10, ry: (x - 0.5) * 10, light: 1 });
    schedule();
  }

  function enter(event) {
    if (event.pointerType !== 'mouse') { reset(true); return; }
    if (!enabled()) return;
    inside = true;
    lastPointer = event;
    measure();
    aim(event);
  }

  function move(event) {
    if (event.pointerType !== 'mouse') { reset(true); return; }
    if (!enabled() || event.buttons) return;
    if (!inside) { enter(event); return; }
    lastPointer = event;
    aim(event);
  }
  const leave = () => reset();
  const preferences = () => reset(true);
  function layout() {
    measure();
    if (inside && lastPointer && enabled()) aim(lastPointer);
  }
  const visibility = new MutationObserver(() => {
    // Closing settles the inner tilt; opening always starts neutral. No GSAP
    // transform or opacity on the outer panel is read, overwritten, or killed.
    reset(panel.getAttribute('aria-hidden') !== 'true');
  });
  visibility.observe(panel, { attributes: true, attributeFilter: ['aria-hidden'] });
  const resize = new ResizeObserver(layout);
  resize.observe(panel);
  panel.addEventListener('pointerenter', enter);
  panel.addEventListener('pointermove', move);
  panel.addEventListener('pointerleave', leave);
  panel.addEventListener('pointercancel', leave);
  surface.addEventListener('scroll', layout, { passive: true });
  window.addEventListener('scroll', layout, { passive: true });
  window.addEventListener('resize', layout, { passive: true });
  reduced.addEventListener('change', preferences);
  reset(true);

  return () => {
    reset(true);
    visibility.disconnect();
    resize.disconnect();
    panel.removeEventListener('pointerenter', enter);
    panel.removeEventListener('pointermove', move);
    panel.removeEventListener('pointerleave', leave);
    panel.removeEventListener('pointercancel', leave);
    surface.removeEventListener('scroll', layout);
    window.removeEventListener('scroll', layout);
    window.removeEventListener('resize', layout);
    reduced.removeEventListener('change', preferences);
  };
}
