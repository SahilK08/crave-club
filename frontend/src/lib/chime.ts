// Shared WebAudio chime. Browsers only allow sound after a tap, so the context is unlocked on the first pointer press.
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    return ctx;
  } catch {
    return null;
  }
}

if (typeof window !== "undefined") {
  const unlock = () => {
    void getCtx()?.resume();
    window.removeEventListener("pointerdown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
}

export function soundReady(): boolean {
  return ctx?.state === "running";
}

export function enableSound() {
  void getCtx()?.resume();
}

// Pleasant 3-note "ding-ding-ding".
export function playChime(notes: number[] = [784, 988, 1319]) {
  const c = getCtx();
  if (!c) return;
  void c.resume();
  notes.forEach((freq, i) => {
    const t = c.currentTime + i * 0.22;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    o.connect(g);
    g.connect(c.destination);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.start(t);
    o.stop(t + 0.65);
  });
  navigator.vibrate?.([200, 100, 200, 100, 400]);
}
