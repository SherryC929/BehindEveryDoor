export const AUDIO_VOLUMES = { bgm: .35, doorOpen: .65, doorClose: .65, placement: .55, ambience: .6 };
export const DOOR_CLOSE_SOUND_DELAY = .5; // Seconds after the existing doorClosingStart label.
export const AMBIENCE_FADE_MS = 150;
const sources = {
  bgm: new URL('../assets/Audio/bgm.mp3', import.meta.url).href,
  doorOpen: new URL('../assets/Audio/door open.mp3', import.meta.url).href,
  doorClose: new URL('../assets/Audio/door close.mp3', import.meta.url).href,
  placement: new URL('../assets/Audio/sticker.mp3', import.meta.url).href,
};
export const BGM_POSITION_KEY = 'behindEveryDoor:bgmPosition:v1';

// One instance per sound per document. No audio participates in scene readiness.
export function createAudioManager({ makeAudio = url => new Audio(url), storage = () => sessionStorage,
  frame = fn => requestAnimationFrame(fn), cancelFrame = id => cancelAnimationFrame(id), now = () => performance.now() } = {}) {
  const tracks = new Map();
  let gallery = false, attempt = 0, blocked = false, pending = false, gestureAttempted = false, fadeId, finishFade, lastSaved = 0;
  let ambience, ambientUrl, ambientFrame, generation = 0, detachOpening, closing = false;
  function cancelAmbientFade() { if (ambientFrame !== undefined) cancelFrame(ambientFrame); ambientFrame = undefined; }
  function stopEncounter() {
    ++generation; closing = false; detachOpening?.(); detachOpening = undefined;
    cancelAmbientFade(); ambience?.pause();
  }
  function openEncounter(occupation) {
    stopEncounter();
    const token = generation;
    // Fetch during the opening sound, without blocking playback or scene loading.
    try {
      if (occupation.ambientAudio && ambientUrl !== occupation.ambientAudio) {
        if (!ambience) ambience = makeAudio(occupation.ambientAudio);
        else ambience.src = occupation.ambientAudio;
        ambientUrl = occupation.ambientAudio; ambience.preload = 'auto'; ambience.load?.();
      }
    } catch {}
    try {
      const opening = track('doorOpen');
      let waiting = true;
      const detach = () => { waiting = false; opening.removeEventListener('ended', ended); opening.removeEventListener('error', detach); };
      const ended = () => {
        if (!waiting || token !== generation) return;
        detach(); detachOpening = undefined;
        if (!occupation.ambientAudio) return;
        try {
          if (!ambience) return;
          ambience.loop = true; ambience.currentTime = 0;
          ambience.volume = Math.max(0, Math.min(1, occupation.ambientVolume ?? AUDIO_VOLUMES.ambience));
          void Promise.resolve(ambience.play()).catch(() => {});
        } catch {}
      };
      detachOpening = detach;
      opening.addEventListener('ended', ended); opening.addEventListener('error', detach);
      opening.pause(); opening.currentTime = 0;
      void Promise.resolve(opening.play()).catch(() => { if (token === generation) { detach(); detachOpening = undefined; } });
    } catch { detachOpening?.(); detachOpening = undefined; }
  }
  function beginClosing() {
    ++generation; detachOpening?.(); detachOpening = undefined; cancelAmbientFade(); closing = true;
    if (!ambience || ambience.paused) return;
    const token = generation, start = now(), volume = ambience.volume;
    function tick() {
      if (token !== generation) return;
      const progress = Math.min(1, (now() - start) / AMBIENCE_FADE_MS);
      ambience.volume = volume * (1 - progress);
      if (progress < 1) ambientFrame = frame(tick);
      else { ambientFrame = undefined; ambience.pause(); }
    }
    ambientFrame = frame(tick);
  }
  function save() {
    const bgm = tracks.get('bgm');
    if (bgm && Number.isFinite(bgm.currentTime)) try { storage().setItem(BGM_POSITION_KEY, String(bgm.currentTime)); } catch {}
  }
  function track(name) {
    if (!tracks.has(name)) {
      const audio = makeAudio(sources[name]); audio.preload = 'none'; audio.loop = name === 'bgm'; audio.volume = AUDIO_VOLUMES[name];
      if (name === 'bgm') {
        audio.volume = 0;
        let position = 0; try { position = Number(storage().getItem(BGM_POSITION_KEY)) || 0; } catch {}
        const restore = () => { if (position > 0) { try { audio.currentTime = Number.isFinite(audio.duration) && audio.duration > 0 ? position % audio.duration : position; position = 0; } catch {} } };
        audio.addEventListener('loadedmetadata', restore, { once: true }); restore();
        audio.addEventListener('timeupdate', () => { if (now() - lastSaved > 2000) { lastSaved = now(); save(); } });
      }
      tracks.set(name, audio);
    }
    return tracks.get(name);
  }
  function cancelFade() { if (fadeId !== undefined) cancelFrame(fadeId); fadeId = undefined; finishFade?.(); finishFade = undefined; }
  function fade(audio, volume) {
    cancelFade();
    return new Promise(resolve => {
      finishFade = resolve; const start = now(), from = audio.volume;
      function tick() {
        const t = Math.min(1, (now() - start) / 300); audio.volume = from + (volume - from) * t;
        if (t < 1) fadeId = frame(tick);
        else { fadeId = undefined; finishFade = undefined; resolve(); }
      }
      fadeId = frame(tick);
    });
  }
  async function start() {
    if (!gallery || pending || blocked) return;
    const token = ++attempt; pending = true;
    try {
      const bgm = track('bgm');
      if (!bgm.paused) { void fade(bgm, AUDIO_VOLUMES.bgm); return; }
      await bgm.play();
      if (token !== attempt || !gallery) { if (!gallery) bgm.pause(); return; }
      void fade(bgm, AUDIO_VOLUMES.bgm);
    } catch { if (token === attempt) blocked = true; }
    finally { if (token === attempt) pending = false; }
  }
  return {
    openEncounter, beginClosing, stopEncounter,
    closeDoorSound() {
      if (!closing) return;
      closing = false; cancelAmbientFade(); ambience?.pause();
      this.play('doorClose');
    },
    enterGallery() { stopEncounter(); if (!gallery) gestureAttempted = false; gallery = true; return start(); },
    // Called once on a genuine user gesture after a rejected autoplay attempt.
    gesture() { if (gallery && blocked && !gestureAttempted) { gestureAttempted = true; blocked = false; return start(); } },
    prepareEffects() {
      for (const name of ['doorOpen', 'doorClose', 'placement']) {
        try { if (!tracks.has(name)) { const audio = track(name); audio.preload = 'auto'; audio.load?.(); } } catch {}
      }
    },
    async leaveGallery() {
      gallery = false; pending = false; const token = ++attempt; const bgm = tracks.get('bgm');
      cancelFade();
      if (bgm && !bgm.paused) await fade(bgm, 0);
      if (token === attempt && !gallery) { bgm?.pause(); save(); }
    },
    play(name) {
      if (name === 'bgm' || !Object.hasOwn(sources, name)) return;
      try { const audio = track(name); audio.pause(); audio.currentTime = 0; void Promise.resolve(audio.play()).catch(() => {}); } catch {}
    },
    // Browser Back/unload cannot wait for asynchronous fades: save and stop now.
    suspend() { stopEncounter(); gallery = false; pending = false; ++attempt; cancelFade(); save(); tracks.forEach(audio => { audio.pause(); if (audio.loop) audio.volume = 0; }); },
  };
}
export const audioManager = createAudioManager();

export function installAudioLifecycle(isGallery) {
  const gesture = event => {
    if (event.isTrusted && (event.type !== 'keydown' || ['Enter', ' '].includes(event.key))) audioManager.gesture();
  };
  window.addEventListener('click', gesture);
  window.addEventListener('keydown', gesture);
  window.addEventListener('pagehide', () => audioManager.suspend());
  window.addEventListener('pageshow', event => { if (event.persisted && isGallery) audioManager.enterGallery(); });
}
