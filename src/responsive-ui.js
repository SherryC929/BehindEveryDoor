// Resolve CSS lengths through layout (custom properties can contain calc/min).
// Cached per viewport, so camera animation does not repeatedly measure tokens.
let probe, cachedKey, cached;
export function readUiTokens() {
  const key = `${innerWidth},${innerHeight}`;
  if (cachedKey === key) return cached;
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;height:0;overflow:hidden;left:0;top:0;';
    probe.setAttribute('aria-hidden', 'true');
    document.body.append(probe);
  }
  const length = name => {
    probe.style.width = `var(--ui-${name})`;
    return probe.getBoundingClientRect().width;
  };
  // Larger sample avoids subpixel rounding of a 1px custom unit.
  const panel = length('panel');
  cached = { panel, unit: panel / 410, panelMin: length('panel-min'),
    questions: length('questions'), answer: length('answer'), answerMin: length('answer-min'),
    clearance: length('clearance'), safe: length('safe') };
  cachedKey = key;
  return cached;
}

export function panelPlacement(viewportWidth, silhouetteRight, ui) {
  const left = Math.max(viewportWidth * .55, silhouetteRight + ui.clearance);
  const available = viewportWidth - ui.safe - left;
  return { left, width: Math.max(ui.panelMin, Math.min(ui.panel, available)), below: available < ui.panelMin };
}
