// Handing the page back while something long runs (loading, landmarks streaming in, textures going up to the GPU),
// in a tab in front or in the background.
//
// A tab in the background draws no frames: requestAnimationFrame waits until it is in front again, and timers are held
// to about one a second (one a minute after five minutes). Loading that waited for frames stopped dead the moment the
// player switched tabs, and a quarter of the loads that finished had spent time in a background tab. So:
//   nextFrame(): in front, the next frame (the loading bar and the flyover keep moving, frames keep their pace); in the
//                background, at once after anything else waiting (a message to ourselves, which nothing throttles). A
//                tab that goes to the background while waiting goes on at once too.
//   nextTask():  after anything else waiting (setTimeout(0) without the background tab's one-a-second hold).
const ch = typeof MessageChannel === 'function' ? new MessageChannel() : null, queue = [];
if (ch) ch.port1.onmessage = () => { for (const r of queue.splice(0)) r(); };

export function nextTask() {
  return new Promise((resolve) => {
    if (!ch) { setTimeout(resolve, 0); return; }
    queue.push(resolve); if (queue.length === 1) ch.port2.postMessage(0);
  });
}

export function nextFrame() {
  if (document.hidden) return nextTask();
  return new Promise((resolve) => {
    let done = false;
    const go = () => { if (done) return; done = true; document.removeEventListener('visibilitychange', go); resolve(); };
    requestAnimationFrame(go);
    document.addEventListener('visibilitychange', go);
  });
}
