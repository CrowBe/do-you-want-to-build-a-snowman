let audioContext: AudioContext | null = null;

const playNotes = (notes: readonly number[], duration = 0.12) => {
  audioContext ??= new AudioContext();
  const now = audioContext.currentTime;
  notes.forEach((frequency, index) => {
    const oscillator = audioContext!.createOscillator();
    const gain = audioContext!.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + index * duration);
    gain.gain.exponentialRampToValueAtTime(0.08, now + index * duration + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (index + 1) * duration);
    oscillator.connect(gain).connect(audioContext!.destination);
    oscillator.start(now + index * duration);
    oscillator.stop(now + (index + 1) * duration + 0.02);
  });
};

export const playPickupSound = () => playNotes([660, 880], 0.09);
export const playSnowPatSound = () => playNotes([220, 294, 370], 0.065);
export const playBuildSound = () => playNotes([392, 523, 659, 784], 0.14);
export const playUnlockSound = () => playNotes([330, 440, 554, 659, 880], 0.1);
