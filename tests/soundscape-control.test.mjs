import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setupSoundscapeControl } from '../src/soundscape-control.js';

test('independent native audio button reflects successful play, stop and loading without mode changes', () => {
  let listener, click, allowed = false, plays = 0, stops = 0;
  const label = {}, icon = { setAttribute(key,value){ this[key]=value; } };
  const button = { attrs:{}, querySelector: name => name === 'span' ? label : icon,
    setAttribute(key,value){this.attrs[key]=value;}, addEventListener(name,fn){click=fn;}, removeEventListener(){click=null;} };
  const manager = { soundscapeState:'idle', subscribeSoundscape(fn){listener=fn;fn('idle');return ()=>{listener=null;};},
    playSoundscape(){plays++;},stopSoundscape(){stops++;} };
  const dispose = setupSoundscapeControl({button,manager,occupation:{},canUse:()=>allowed});
  click();assert.equal(plays,0);allowed=true;click();assert.equal(plays,1);
  listener('loading');assert.equal(button.disabled,true);assert.equal(label.textContent,'Soundscape');
  manager.soundscapeState='playing';listener('playing');assert.equal(button.disabled,false);
  assert.equal(label.textContent,'Stop');assert.equal(button.attrs['aria-pressed'],'true');click();assert.equal(stops,1);
  listener('idle');assert.equal(label.textContent,'Soundscape');assert.equal(button.attrs['aria-pressed'],'false');
  dispose();assert.equal(listener,null);assert.equal(click,null);
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const markup=html.match(/<button[^>]*id="soundscape"[^>]*>/)[0];
  assert.doesNotMatch(markup,/data-mode/);assert.match(markup,/type="button"/);
});
