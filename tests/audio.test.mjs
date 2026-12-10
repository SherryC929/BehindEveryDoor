import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAudioManager, AUDIO_VOLUMES, BGM_POSITION_KEY } from '../src/audio-manager.js';

function fixture(values = new Map()) {
  const tracks = [], frames = new Map(); let time = 0, id = 0;
  const manager = createAudioManager({
    storage: () => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) }),
    now: () => time, frame: fn => { frames.set(++id, fn); return id; }, cancelFrame: key => frames.delete(key),
    makeAudio: url => {
      const audio = { src: url, paused: true, currentTime: 0, duration: 100, events: {}, calls: 0,
        addEventListener(name, fn) { this.events[name] = fn; }, pause() { this.paused = true; },
        removeEventListener(name, fn) { if (this.events[name] === fn) delete this.events[name]; },
        play() { this.calls++; if (this.reject) return Promise.reject(new Error('blocked')); this.paused = false; return Promise.resolve(); },
      }; tracks.push(audio); return audio;
    },
  });
  return { manager, tracks, values, step() { time += 300; const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn()); } };
}

test('Gallery loops, fades, stores position and resumes across documents without duplicated tracks', async () => {
  const f = fixture(); await f.manager.enterGallery(); f.step();
  assert.equal(f.tracks.length, 1); assert.equal(f.tracks[0].loop, true); assert.equal(f.tracks[0].volume, AUDIO_VOLUMES.bgm);
  await f.manager.enterGallery(); f.step(); assert.equal(f.tracks.length, 1);
  f.tracks[0].currentTime = 42; const leaving = f.manager.leaveGallery(); f.step(); await leaving;
  assert.equal(f.tracks[0].paused, true); assert.equal(f.values.get(BGM_POSITION_KEY), '42');
  const next = fixture(f.values); await next.manager.enterGallery(); next.step(); assert.equal(next.tracks[0].currentTime, 42);
  next.manager.suspend(); assert.equal(next.tracks[0].paused, true);
});

test('blocked autoplay retries only on a gesture and failures never escape into UI', async () => {
  const f = fixture(); f.manager.play('placement'); const placement = f.tracks[0]; placement.reject = true;
  f.manager.play('placement');
  await f.manager.enterGallery(); f.step(); const bgm = f.tracks[1];
  f.manager.suspend(); bgm.reject = true;
  await f.manager.enterGallery(); const calls = bgm.calls;
  await f.manager.enterGallery(); assert.equal(bgm.calls, calls);
  await f.manager.gesture(); assert.equal(bgm.calls, calls + 1);
  await f.manager.gesture(); assert.equal(bgm.calls, calls + 1);
});

test('rapid leave/resume cancels the old fade; sound effects reuse instances and valid encoded assets', async () => {
  const f = fixture(); await f.manager.enterGallery(); f.step();
  const leave = f.manager.leaveGallery(); await f.manager.enterGallery(); f.step(); await leave;
  assert.equal(f.tracks[0].paused, false); assert.equal(f.tracks[0].volume, AUDIO_VOLUMES.bgm);
  for (const name of ['doorOpen', 'doorClose', 'placement']) { f.manager.play(name); f.manager.play(name); }
  assert.equal(f.tracks.length, 4);
  for (const audio of f.tracks) assert.ok(fs.existsSync(new URL(audio.src)));
  assert.equal(f.tracks[1].loop, false); assert.equal(f.tracks[1].calls, 2);
});

test('ambient loop starts only after opening ends, survives mode-neutral time and resets on reopening', async () => {
  const f = fixture(), occupation = { ambientAudio: 'ambient.mp3', ambientVolume: .48 };
  f.manager.openEncounter(occupation);
  const ambient = f.tracks.find(t => t.src === 'ambient.mp3'), opening = f.tracks.find(t => t.src.includes('door%20open'));
  assert.equal(ambient.calls, 0); opening.events.ended(); await Promise.resolve();
  assert.equal(ambient.calls, 1); assert.equal(ambient.loop, true); assert.equal(ambient.volume, .48);
  ambient.currentTime = 12; f.step(); assert.equal(ambient.currentTime, 12);
  f.manager.beginClosing(); f.step(); assert.equal(ambient.paused, true);
  f.manager.closeDoorSound(); assert.equal(f.tracks.find(t => t.src.includes('door%20close')).calls, 1);
  f.manager.closeDoorSound(); assert.equal(f.tracks.find(t => t.src.includes('door%20close')).calls, 1);
  f.manager.openEncounter(occupation); opening.events.ended(); assert.equal(ambient.currentTime, 0);
  assert.equal(f.tracks.filter(t => t.src === 'ambient.mp3').length, 1);
});

test('close, Scrapbook and page exit cancel stale opening listeners and pending closing sound', () => {
  for (const stop of ['beginClosing', 'stopEncounter', 'suspend']) {
    const f = fixture(); f.manager.openEncounter({ ambientAudio: 'ambient.mp3' });
    const opening = f.tracks.find(t => t.src.includes('door%20open')), ended = opening.events.ended;
    f.manager[stop](); ended();
    assert.equal(f.tracks.find(t => t.src === 'ambient.mp3').calls, 0);
    assert.equal(opening.events.ended, undefined);
    f.manager.stopEncounter(); f.manager.closeDoorSound();
    assert.equal(f.tracks.some(t => t.src.includes('door%20close')), false);
  }
});
