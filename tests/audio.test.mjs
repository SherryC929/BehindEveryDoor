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


test('opening never starts ambience; explicit playback is once, full volume and restartable', async () => {
  const f = fixture(), occupation = { ambientAudio: 'ambient.mp3', ambientVolume: .48 };
  f.manager.openEncounter(occupation);
  assert.equal(f.tracks.length, 1); assert.equal(f.tracks[0].events.ended, undefined);
  assert.equal(f.manager.soundscapeState, 'idle');
  await f.manager.playSoundscape(occupation);
  const ambient = f.tracks[1];
  assert.equal(ambient.loop, false); assert.equal(ambient.volume, .48);
  assert.equal(f.manager.soundscapeState, 'playing');
  ambient.currentTime = 12; f.step(); assert.equal(ambient.currentTime, 12);
  await f.manager.playSoundscape(occupation); assert.equal(ambient.calls, 1);
  f.manager.stopSoundscape(); f.step();
  assert.equal(ambient.paused, true); assert.equal(ambient.currentTime, 0);
  assert.equal(f.manager.soundscapeState, 'idle');
  await f.manager.playSoundscape(occupation); assert.equal(ambient.calls, 2);
  ambient.events.ended(); assert.equal(f.manager.soundscapeState, 'idle');
  assert.equal(ambient.currentTime, 0); assert.equal(ambient.events.ended, undefined);
  f.step(); assert.equal(ambient.calls, 2);
});

test('close, Scrapbook, Gallery and page exit reset soundscape without restarting on reopen', async () => {
  for (const stop of ['beginClosing', 'stopEncounter', 'suspend', 'enterGallery']) {
    const f = fixture(); await f.manager.playSoundscape({ ambientAudio: 'ambient.mp3' });
    const ambient = f.tracks[0], ended = ambient.events.ended;
    ambient.currentTime = 12; f.manager[stop](); f.step(); ended();
    assert.equal(ambient.paused, true); assert.equal(ambient.currentTime, 0);
    assert.equal(f.manager.soundscapeState, 'idle');
    f.manager.openEncounter(); assert.equal(ambient.calls, 1);
    f.manager.beginClosing(); f.manager.closeDoorSound(); f.manager.closeDoorSound();
    assert.equal(f.tracks.find(t => t.src.includes('door%20close')).calls, 1);
    f.manager.stopEncounter(); f.manager.closeDoorSound();
    assert.equal(f.tracks.find(t => t.src.includes('door%20close')).calls, 1);
  }
});

test('failed playback and stale async completions cannot change a newer soundscape state', async () => {
  const f = fixture(), occupation = { ambientAudio: 'ambient.mp3' };
  const states = []; const unsubscribe = f.manager.subscribeSoundscape(state => states.push(state));
  await f.manager.playSoundscape(occupation); const ambient = f.tracks[0];
  ambient.events.error(); assert.equal(f.manager.soundscapeState, 'idle');
  ambient.reject = true; await f.manager.playSoundscape(occupation);
  assert.equal(f.manager.soundscapeState, 'idle'); assert.equal(ambient.events.ended, undefined);
  let resolve; ambient.play = () => new Promise(done => { resolve = done; });
  const pending = f.manager.playSoundscape(occupation);
  assert.equal(f.manager.soundscapeState, 'loading');
  await f.manager.playSoundscape(occupation); // duplicate while loading is ignored
  const staleEnded = ambient.events.ended;
  f.manager.suspend(); resolve(); await pending; staleEnded();
  assert.equal(f.manager.soundscapeState, 'idle');
  assert.equal(ambient.currentTime, 0); assert.equal(ambient.paused, true);
  unsubscribe(); const count=states.length; f.manager.stopEncounter(); assert.equal(states.length,count);
});

test('all six exact-case ambient files remain present', () => {
  for (const folder of ['Lamplighter','Foley Artist','Perfumer','Piano Tuner','Beekeeper','Aquarist']) {
    assert.ok(fs.existsSync(new URL('../assets/'+folder+'/Audio.mp3', import.meta.url)));
  }
});
