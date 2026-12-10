import * as THREE from 'three';
import gsap from 'gsap';
import { readUiTokens } from './responsive-ui.js';
import { conversations } from './conversation-data.js';
import { createConversationPlayer } from './conversation-player.js';

// Local head anchor and spacing are art-direction parameters, not viewport coordinates.
export const CONVERSATION_HEAD = [0.12, 3.12, 0];
export const ANSWER_GAP = 32;
export function setupQuestions({ camera, canvas, getCharacter, canAsk, occupation = 'lamplighter', onAsk = () => {}, dialogue, headAnchor = CONVERSATION_HEAD }) {
  const data = dialogue || conversations[occupation], root = document.querySelector('#questions-view');
  const options = root.querySelector('.question-options'), user = root.querySelector('.user-bubble');
  const answer = root.querySelector('.answer-bubble'), measure = answer.querySelector('.answer-measure'), visible = answer.querySelector('.answer-text');
  const thinking = root.querySelector('.thinking-bubble'), followup = root.querySelector('.ask-again');
  const status = root.querySelector('.conversation-status');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  root.querySelector('.conversation-disclaimer').textContent = data.disclaimer;
  const buttons = data.questions.map(entry => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'question-option'; button.setAttribute('aria-pressed', 'false');
    const text = document.createElement('span'); text.textContent = entry.question;
    const arrow = document.createElement('span'); arrow.textContent = '\u2192'; arrow.setAttribute('aria-hidden', 'true');
    button.append(text, arrow); options.append(button);
    button.addEventListener('click', () => { if (canAsk()) player.choose(entry.id); });
    return button;
  });
  let active = false, layoutKey = '', hasTurn = false, dotTween;
  const fades = [user, answer, thinking];
  function killVisuals() { gsap.killTweensOf(fades); dotTween?.kill(); dotTween = null; }
  function hideThinking() { dotTween?.kill(); dotTween = null; gsap.set(thinking, { autoAlpha: 0 }); }
  function reveal(element, x) { gsap.fromTo(element, { autoAlpha: 0, x }, { autoAlpha: 1, x: 0, duration: reduced.matches ? 0 : .3, ease: 'sine.out', overwrite: true }); }
  function mark(entry, asked) { buttons.forEach((button, index) => { button.setAttribute('aria-pressed', String(data.questions[index].id === entry?.id)); button.classList.toggle('was-asked', asked.has(data.questions[index].id)); }); }
  const player = createConversationPlayer({ questions: data.questions, reduced: () => reduced.matches, render: {
    select(entry, asked) { onAsk(entry); mark(entry, asked); hasTurn = true; root.classList.add('has-turn'); followup.hidden = false; status.textContent = ''; },
    exit() { killVisuals(); gsap.to(fades, { autoAlpha: 0, x: -5, duration: .23, overwrite: true }); },
    prepare(entry) { killVisuals(); hideThinking(); user.textContent = entry.question; measure.textContent = entry.answer; visible.textContent = ''; layoutKey = ''; layout(); },
    question() { reveal(user, 10); },
    think() { reveal(thinking, -4); dotTween = gsap.to(thinking.children, { opacity: .35, duration: .3, stagger: .1, repeat: -1, yoyo: true }); },
    answer() { hideThinking(); reveal(answer, -8); },
    text(value) { visible.textContent = value; },
    complete() { status.textContent = visible.textContent; },
    welcome(asked) {
      killVisuals(); hasTurn = false; root.classList.remove('has-turn'); followup.hidden = true; mark(null, asked); user.textContent = ''; status.textContent = '';
      measure.textContent = visible.textContent = data.welcome; gsap.set([user, thinking], { autoAlpha: 0 }); gsap.set(answer, { autoAlpha: 1, x: 0 }); layoutKey = ''; layout();
    },
    clear() {
      killVisuals();
      gsap.to(fades, { autoAlpha: 0, duration: reduced.matches ? 0 : .2, overwrite: true, onComplete() {
        user.textContent = measure.textContent = visible.textContent = status.textContent = '';
      } });
    },
  } });
  answer.addEventListener('click', () => { if (canAsk()) player.skip(); });
  answer.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (canAsk()) player.skip(); } });
  reduced.addEventListener('change', () => { if (reduced.matches) player.skip(); });
  function layout() {
    if (!active || !getCharacter()) return;
    const key = `${innerWidth},${innerHeight},${camera.position.toArray()},${camera.quaternion.toArray()},${hasTurn},${measure.textContent}`;
    if (key === layoutKey) return;
    layoutKey = key;
    camera.updateMatrixWorld(); getCharacter().updateWorldMatrix(true, false);
    const rect = canvas.getBoundingClientRect();
    const point = getCharacter().localToWorld(new THREE.Vector3(...headAnchor)).project(camera);
    const head = { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
    const ui = readUiTokens(), unit = ui.unit;
    const rightWidth = Math.min(ui.questions, innerWidth * .33), rightLeft = innerWidth - ui.safe - rightWidth;
    const toolsRight = document.querySelector('#reflection-tools')?.getBoundingClientRect().right || 104 * unit;
    const left = Math.max(toolsRight + 12 * unit, head.x + ANSWER_GAP * unit);
    const width = Math.min(ui.answer, rightLeft - left - 26 * unit);
    const flow = innerWidth <= 1100 || innerHeight < 780 || width < ui.answerMin;
    document.body.classList.toggle('questions-flow', flow);
    root.style.setProperty('--questions-width', `${rightWidth}px`);
    root.style.setProperty('--answer-left', `${left}px`);
    root.style.setProperty('--answer-width', `${Math.max(ui.answerMin, width)}px`);
    const titleBottom = document.querySelector('.explore-back')?.getBoundingClientRect().bottom || 72;
    const top = Math.max(titleBottom + 24 * unit, head.y - 30 * unit);
    root.style.setProperty('--answer-top', `${top}px`);
    root.style.setProperty('--tail-top', `${Math.max(15, Math.min(answer.offsetHeight - 20, head.y - top))}px`);
    root.style.setProperty('--question-top', `${titleBottom + 25 * unit}px`);
    root.style.setProperty('--thinking-flow-top', `${hasTurn ? user.offsetHeight + 20 : 0}px`);
    // Full invisible answer text reserves dimensions before the first glyph.
    // The answer and choices occupy separate columns; only the user bubble
    // reserves vertical space above the choices, keeping all six accessible.
    const optionsTop = hasTurn ? titleBottom + 25 * unit + user.offsetHeight + 32 * unit : titleBottom + 60 * unit;
    root.style.setProperty('--options-top', `${optionsTop}px`);
    const choices = root.querySelector('.question-choices');
    if (!flow && (optionsTop + choices.offsetHeight + 24 * unit > innerHeight || top + answer.offsetHeight + 24 * unit > innerHeight)) document.body.classList.add('questions-flow');
  }
  return {
    enter() { active = true; player.enter(); },
    leave() { active = false; player.leave(); layoutKey = ''; },
    layout,
  };
}
