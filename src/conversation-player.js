import gsap from 'gsap';

export const TYPEWRITER_SECONDS_PER_CHARACTER = 0.018;
// One owned timeline: a new selection, leaving the mode, or reset kills every
// callback/tween from the previous turn. No timers or accumulated chat history.
export function createConversationPlayer({ questions, render, reduced = () => false }) {
  let timeline, current = null, active = false;
  const asked = new Set();
  function stop() { timeline?.kill(); timeline = null; }
  function choose(id) {
    if (!active) return;
    const entry = questions.find(item => item.id === id);
    if (!entry) return;
    stop(); current = entry; asked.add(id);
    render.select(entry, asked);
    if (reduced()) { render.prepare(entry); render.question(); render.answer(); render.text(entry.answer); render.complete(); return; }
    render.exit();
    const glyphs = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(entry.answer)].map(item => item.segment);
    const progress = { count: 0 };
    timeline = gsap.timeline()
      .call(() => { render.prepare(entry); render.question(); }, [], .25)
      .call(() => render.think(), [], .55)
      .call(() => render.answer(), [], 1)
      .to(progress, { count: glyphs.length, duration: glyphs.length * TYPEWRITER_SECONDS_PER_CHARACTER, ease: 'none', onUpdate: () => render.text(glyphs.slice(0, Math.floor(progress.count)).join('')), onComplete: () => { render.text(entry.answer); render.complete(); } }, 1);
  }
  return {
    choose,
    enter() { stop(); active = true; current = null; render.welcome(asked); },
    leave() { stop(); active = false; current = null; render.clear(); },
    skip() { if (!active || !current) return; stop(); render.prepare(current); render.question(); render.answer(); render.text(current.answer); render.complete(); },
    get timeline() { return timeline; },
  };
}
