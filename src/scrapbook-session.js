// Preserve live playheads and the actual control permission, including a camera
// transition already in flight. No mode/pose/page/draft is reset by the book.
export function suspendScrapbookScene(controls, timeline, cancelDrag) {
  cancelDrag();
  const enabled = controls.enabled, paused = timeline.paused();
  controls.enabled = false; timeline.pause();
  let resumed = false;
  return () => {
    if (resumed) return;
    resumed = true; controls.enabled = enabled; timeline.paused(paused);
  };
}
