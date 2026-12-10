import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { panelPlacement, readUiTokens } from '../src/responsive-ui.js';

const css = fs.readFileSync(new URL('../src/responsive-tokens.css', import.meta.url), 'utf8');
// Evaluate the actual token declaration, not a second production sizing formula.
// This is a numeric contract test, not a browser CSS/layout verification.
function unitAt(width, height) {
  const expression = css.match(/--ui-unit:\s*([^;]+)/)[1]
    .replace(/([\d.]+)dvh/g, (_, n) => String(Number(n) * height / 100))
    .replace(/([\d.]+)vw/g, (_, n) => String(Number(n) * width / 100))
    .replace(/px/g, '').replace(/calc\(/g, '(').replace(/min\(/g, 'Math.min(');
  return new Function('clamp', `return ${expression}`)((low, value, high) => Math.min(high, Math.max(low, value)));
}
test('UI tokens preserve baseline, grow with both axes, and cap ultrawide/4K sizes', () => {
  for (const [w,h,expected] of [[390,844,1],[768,1024,1],[1280,720,1],[1440,900,1],[1920,1080,1.25],[2560,1440,1.5],[3440,1440,1.5],[3840,2160,1.5]]) {
    const unit = unitAt(w,h);
    assert.ok(Math.abs(unit - expected) < 1e-6, `${w} x ${h}`);
    assert.ok(410 * unit <= 615); assert.ok(13.5 * unit >= 13.5);
  }
  assert.equal(unitAt(3440,720), 1);
  assert.ok(unitAt(1920,900) <= 1.000001);
});
test('panel placement respects silhouette clearance, screen margin and flow fallback', () => {
  for (const width of [1280,1440,1920,2560,3440,3840]) {
    const unit = unitAt(width,width*9/16);
    const ui = { panel:410*unit, panelMin:330*unit, clearance:28*unit, safe:Math.min(96,width*.04) };
    const placement = panelPlacement(width,width*.50,ui);
    assert.ok(placement.left >= width*.50+ui.clearance);
    if (!placement.below) assert.ok(placement.left+placement.width <= width-ui.safe+.001);
    assert.equal(panelPlacement(width,width-100,ui).below,true);
  }
});
test('CSS length bridge caches camera-frame reads and remeasures after viewport resize', () => {
  const saved = { document:globalThis.document, innerWidth:globalThis.innerWidth, innerHeight:globalThis.innerHeight };
  let reads=0;
  const values={panel:410,'panel-min':330,questions:430,answer:370,'answer-min':240,clearance:28,safe:57.6};
  const probe={style:{},setAttribute(){},getBoundingClientRect(){reads++;return {width:values[this.style.width.match(/--ui-([^)]*)/)[1]]};}};
  globalThis.document={createElement:()=>probe,body:{append(){}}};
  globalThis.innerWidth=1440;globalThis.innerHeight=900;
  try {
    assert.equal(readUiTokens().panel,410);const initial=reads;
    readUiTokens();assert.equal(reads,initial);
    globalThis.innerWidth=1920;values.panel=512.5;
    assert.equal(readUiTokens().unit,1.25);assert.ok(reads>initial);
  } finally { Object.assign(globalThis,saved); }
});
