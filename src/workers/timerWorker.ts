// Background Timer Web Worker for Zenith Focus Countdown & Stopwatch
// Keeps accurate 1000ms cadence even if browser tab / phone screen dims or sleeps

let timerId: ReturnType<typeof setInterval> | null = null;
let currentMode: 'countdown' | 'stopwatch' = 'countdown';

self.onmessage = (e: MessageEvent) => {
  const { command, mode } = e.data || {};

  switch (command) {
    case 'start': {
      if (mode) currentMode = mode;
      if (timerId) clearInterval(timerId);
      timerId = setInterval(() => {
        self.postMessage({ type: 'tick', mode: currentMode });
      }, 1000);
      break;
    }
    case 'pause':
    case 'stop': {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      break;
    }
    case 'reset': {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      self.postMessage({ type: 'reset' });
      break;
    }
    default:
      break;
  }
};

export {};
