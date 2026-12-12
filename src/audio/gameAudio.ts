let context: AudioContext | undefined;
let enabled = true;

export function setAudio(on: boolean) {
  enabled = on;
  if (!on) {
    window.speechSynthesis?.cancel();
    void context?.suspend();
  } else if (window.AudioContext) {
    try {
      context ??= new AudioContext();
      void context.resume().catch(() => {});
    } catch {
      /* A device without audio can still play. */
    }
  }
}

/** Optional prompts stay on the device. All guidance also has a picture. */
export function say(line: string) {
  if (!enabled || !context || !window.speechSynthesis) return;
  const voice = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith("en"));
  if (!voice) return;
  const words = new SpeechSynthesisUtterance(line);
  words.voice = voice;
  words.rate = 0.88;
  words.pitch = 1.16;
  speechSynthesis.cancel();
  speechSynthesis.speak(words);
}

const playNotes = (notes: readonly number[], duration = 0.12, volume = 0.065) => {
  const audio = context;
  if (!audio || !enabled) return;
  const now = audio.currentTime;
  notes.forEach((frequency, index) => {
    const start = now + index * duration;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 2.4);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration * 2.5);
  });
};

export const playPickupSound = () => playNotes([660, 880], 0.09);
export const playSnowPatSound = () => playNotes([220, 294, 370], 0.065);
export const playBuildSound = () => playNotes([392, 523, 659, 784], 0.14);
export const playUnlockSound = () => playNotes([330, 440, 554, 659, 880], 0.1);
export const giggle = () => playNotes([830, 1108, 987, 1318], 0.075, 0.04);
export const skateSong = () =>
  playNotes([523, 659, 784, 988, 880, 784, 659, 587, 523, 392, 523, 659, 784, 880, 659, 523], 0.32, 0.032);
