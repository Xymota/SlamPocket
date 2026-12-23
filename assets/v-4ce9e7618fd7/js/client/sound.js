// Short synthesised sounds. Off until the player turns them on.
const key = 'slampocket-sound';
let context;
export const soundOn = () => localStorage.getItem(key) === '1';
export function toggleSound() {
  localStorage.setItem(key, soundOn() ? '0' : '1');
  play('flip');
}

const notes = { tear: [[180, 0.12, 'sawtooth']], flip: [[520, 0.07, 'triangle']], fresh: [[660, 0.09, 'triangle'], [880, 0.14, 'triangle']], rare: [[523, 0.1, 'square'], [659, 0.1, 'square'], [784, 0.1, 'square'], [1047, 0.3, 'square']] };
export function play(name) {
  if (!soundOn()) return;
  context ??= new AudioContext();
  let at = context.currentTime;
  for (const [pitch, length, type] of notes[name]) {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = type;
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.08, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + length);
    tone.connect(volume).connect(context.destination);
    tone.start(at);
    tone.stop(at + length);
    at += length * 0.8;
  }
}
