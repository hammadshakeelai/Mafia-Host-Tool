// Simple 8-bit style sound generator using Web Audio API
const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

function playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1) {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.start();
  oscillator.stop(audioCtx.currentTime + duration);
}

export const playClickSound = () => {
  playTone(600, 'square', 0.1, 0.05);
  setTimeout(() => playTone(800, 'square', 0.1, 0.05), 50);
};

export const playJoinSound = () => {
  playTone(440, 'square', 0.1, 0.05);
  setTimeout(() => playTone(554, 'square', 0.1, 0.05), 100);
  setTimeout(() => playTone(659, 'square', 0.2, 0.05), 200);
};

export const playStartSound = () => {
  playTone(300, 'sawtooth', 0.2, 0.1);
  setTimeout(() => playTone(400, 'sawtooth', 0.2, 0.1), 150);
  setTimeout(() => playTone(500, 'sawtooth', 0.4, 0.1), 300);
};

export const playDeathSound = () => {
  playTone(200, 'sawtooth', 0.3, 0.1);
  setTimeout(() => playTone(150, 'sawtooth', 0.4, 0.1), 150);
};

export const playRoleRevealSound = () => {
  playTone(800, 'sine', 0.1, 0.1);
  setTimeout(() => playTone(1200, 'sine', 0.3, 0.1), 100);
};
