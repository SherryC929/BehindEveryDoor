import * as THREE from 'three';
import { DOOR_WIDTH } from './door-placement.js';

export const NOTE_SIZE_FRACTION = 0.33;
export const NOTE_RESOLUTION = 1024;
export const NOTE_FONT = 'Georgia, "Times New Roman", "Microsoft YaHei", sans-serif';
export const NOTE_MAX_FONT_SIZE = 56;
export const isNoteValid = text => Boolean(text.trim());
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

// Preserve every character and explicit newline. Word boundaries are preferred;
// grapheme fallback also handles CJK and long unbroken strings without clipping.
export function wrapNote(text, measure, width) {
  const lines = [];
  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    let line = '';
    for (const { segment } of segmenter.segment(paragraph)) {
      if (line && measure(line + segment) > width) {
        const space = line.lastIndexOf(' ');
        if (space >= 0 && space < line.length - 1) {
          lines.push(line.slice(0, space + 1)); line = line.slice(space + 1);
        } else { lines.push(line); line = ''; }
        if (line && measure(line + segment) > width) { lines.push(line); line = ''; }
      }
      line += segment;
    }
    lines.push(line);
  }
  return lines;
}

export function layoutNote(text, measureAtSize, width, height, maxSize = NOTE_MAX_FONT_SIZE) {
  let size = maxSize;
  while (true) {
    const lines = wrapNote(text, value => measureAtSize(value, size), width);
    if (lines.length * size * 1.4 <= height && lines.every(line => measureAtSize(line, size) <= width)) return { lines, size, lineHeight: size * 1.4 };
    size *= 0.94;
  }
}

export function createNoteAsset(text, color, doorWidth = DOOR_WIDTH) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = NOTE_RESOLUTION;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Deterministic, very faint paper fibers; the source text remains independent.
  ctx.fillStyle = 'rgba(90,75,70,.025)';
  for (let i = 0; i < 4500; i++) ctx.fillRect((i * 137) % 1024, (i * 317) % 1024, 1, 2);
  const padding = 84;
  const layout = layoutNote(text, (value, size) => { ctx.font = `${size}px ${NOTE_FONT}`; return ctx.measureText(value).width; }, canvas.width - padding * 2, canvas.height - padding * 2);
  ctx.font = `${layout.size}px ${NOTE_FONT}`; ctx.textBaseline = 'top'; ctx.fillStyle = '#514b60';
  layout.lines.forEach((line, index) => ctx.fillText(line, padding, padding + index * layout.lineHeight));
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return { id: 'note', type: 'note', text, color, ownsTexture: true, texture, url: canvas.toDataURL(), width: doorWidth * NOTE_SIZE_FRACTION, height: doorWidth * NOTE_SIZE_FRACTION };
}
