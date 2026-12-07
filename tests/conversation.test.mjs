import test from 'node:test';
import assert from 'node:assert/strict';
import gsap from 'gsap';
import * as THREE from 'three';
import { conversations } from '../src/conversation-data.js';
import { createConversationPlayer, TYPEWRITER_SECONDS_PER_CHARACTER } from '../src/conversation-player.js';
import { cameraViews, cameraRoute } from '../src/camera-views.js';
import { characterStanding } from '../src/encounter-path.js';

test('six stable questions, fictional disclaimer, no real-person dialogue attribution', () => {
  const data = conversations.lamplighter;
  assert.equal(data.questions.length, 6);
  assert.equal(new Set(data.questions.map(entry => entry.id)).size, 6);
  assert.deepEqual(data.questions.map(entry => entry.question), [
    'Do all lamplighters still light lamps by hand?', 'What do you love most about your job?',
    'What is the hardest part of your job?', "Don't you get bored doing the same thing every day?",
    'How do people react when they see you?', 'Would you recommend this job to someone like me?',
  ]);
  assert.equal(data.disclaimer, 'Fictional dialogue inspired by real occupations and documented experiences.');
  assert.deepEqual(data.questions.map(entry => entry.answer), [
    'Not anymore! Many gas lamps now operate on timers. Some lamplighters spend more time maintaining mechanisms, cleaning glass, and repairing lamps than actually lighting them.',
    'Watching a dark street slowly come to life. I also enjoy the unexpected conversations with strangers. Even when I walk the same route, I never know who I might meet.',
    "Probably the working hours. In summer, I may have to be out before three in the morning. Rain or snow doesn't give me a day off, either. It can be exhausting.",
    'Sometimes. Repetition can be tiring, but it can also be comforting. The streets, the weather, and the people are always changing, even when my route stays the same.',
    "Many people stop to watch or ask for a photograph. It's lovely to see their curiosity, although being treated like a tourist attraction can feel a little overwhelming sometimes.",
    "If you enjoy quiet routines, working outdoors, and caring for old things, you might love it. But think about the unusual hours and limited opportunities, too. An interesting job isn't necessarily the right job for everyone.",
  ]);
  assert.doesNotMatch(JSON.stringify(data), /Robert|Molendo/);
  assert.ok(TYPEWRITER_SECONDS_PER_CHARACTER >= .015 && TYPEWRITER_SECONDS_PER_CHARACTER <= .025);
});

test('single-turn replacement, repeated questions, skip, leave and reduced-motion cleanup', () => {
  const data = conversations.lamplighter;
  const state = { text: '', preparations: [], clears: 0, complete: 0 };
  let reduced = false;
  const player = createConversationPlayer({ questions: data.questions, reduced: () => reduced, render: {
    select(entry, asked) { state.selected = entry.id; state.asked = [...asked]; },
    exit() {}, prepare(entry) { state.preparations.push(entry.id); state.text = ''; },
    question() {}, think() {}, answer() {}, text(value) { state.text = value; },
    complete() { state.complete++; }, welcome() { state.text = data.welcome; }, clear() { state.text = ''; state.clears++; },
  } });
  try {
    player.enter(); assert.equal(state.text, data.welcome);
    player.choose(data.questions[0].id); const first = player.timeline.pause(); first.seek(1.5, false);
    assert.ok(state.text.length > 0 && state.text.length < data.questions[0].answer.length);
    player.choose(data.questions[1].id); assert.equal(first.parent, null);
    const second = player.timeline.pause(); second.seek(.6, false);
    assert.equal(state.preparations.at(-1), data.questions[1].id);
    player.skip(); assert.equal(player.timeline, null); assert.equal(state.text, data.questions[1].answer);
    player.choose(data.questions[1].id); const repeated = player.timeline.pause(); repeated.totalProgress(1, false);
    assert.equal(state.text, data.questions[1].answer); assert.equal(state.asked.length, 2);
    player.choose(data.questions[2].id); const interrupted = player.timeline.pause(); player.leave();
    assert.equal(interrupted.parent, null); assert.equal(player.timeline, null); assert.equal(state.text, '');
    player.choose(data.questions[3].id); assert.equal(player.timeline, null);
    player.enter(); assert.equal(state.text, data.welcome);
    reduced = true; player.choose(data.questions[5].id);
    assert.equal(state.text, data.questions[5].answer); assert.equal(player.timeline, null);
  } finally { player.leave(); gsap.ticker.sleep(); }
});

test('Conversation preset preserves full silhouette; routes start from current pose', () => {
  for (const preset of [cameraViews.encounter, cameraViews.reflection]) {
    const camera = new THREE.PerspectiveCamera(36, 1.6, .1, 50);
    camera.position.fromArray(preset.position);
    const controls = { target: new THREE.Vector3(...preset.target) };
    const start = camera.position.clone(); const route = cameraRoute(camera, controls, cameraViews.conversation);
    route(0); assert.ok(start.distanceTo(camera.position) < 1e-8); route(1);
    assert.ok(camera.position.distanceTo(new THREE.Vector3(...cameraViews.conversation.position)) < 1e-8);
    camera.updateMatrixWorld();
    for (const x of [-.886, .929]) for (const y of [0, 4]) {
      const point = new THREE.Vector3(x, y, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, cameraViews.conversation.characterYaw).add(characterStanding).project(camera);
      assert.ok(point.y > -1 && point.y < 1);
      assert.ok((point.x + 1) / 2 - .18 > 0 && (point.x + 1) / 2 - .18 < .55);
    }
  }
});
