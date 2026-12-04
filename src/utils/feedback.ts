import { safeSetItem } from './storage';

/**
 * Conferme di salvataggio: un suono morbido e una vibrazione breve. Entrambi si possono
 * spegnere in Impostazioni. Il suono si genera con Web Audio, nessun file da scaricare.
 *
 * Su iPhone il suono non si sente con il tasto silenzioso attivo.
 */

const SOUND_KEY = 'confirm_sound';
const HAPTIC_KEY = 'confirm_haptic';

export const soundEnabled = (): boolean => localStorage.getItem(SOUND_KEY) !== '0';
export const hapticEnabled = (): boolean => localStorage.getItem(HAPTIC_KEY) !== '0';
export const setSoundEnabled = (on: boolean): void => void safeSetItem(SOUND_KEY, on ? '1' : '0');
export const setHapticEnabled = (on: boolean): void => void safeSetItem(HAPTIC_KEY, on ? '1' : '0');

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx || ctx.state === 'closed') {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Un rintocco morbido: nota di base più una nota più acuta e leggera, che si spegne piano. */
function bell(c: AudioContext, freq: number, start: number, length: number, gain: number): void {
  const t0 = c.currentTime + start;
  [
    { f: freq, g: gain },
    { f: freq * 2, g: gain * 0.22 },
  ].forEach(({ f, g }) => {
    const osc = c.createOscillator();
    const env = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t0);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(g, t0 + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
    osc.connect(env).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + length + 0.05);
  });
}

function saveChime(): void {
  const c = audio();
  if (!c) return;
  bell(c, 523.25, 0, 1.7, 0.05); // do
  bell(c, 783.99, 0.15, 2.0, 0.045); // sol
}

function awardChime(): void {
  const c = audio();
  if (!c) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(c, f, i * 0.2, 2.6, 0.045)); // do mi sol do
}

/** Il suono per un salvataggio, se non l'hai spento. Va chiamato dentro un tocco. */
export function playSaveChime(): void {
  if (soundEnabled()) saveChime();
}

/** Il suono per il premio dell'obiettivo. */
export function playAwardChime(): void {
  if (soundEnabled()) awardChime();
}

/** Per sentire il suono mentre lo si accende nelle impostazioni. */
export function previewChime(): void {
  saveChime();
}

export function buzz(pattern: number | number[]): void {
  if (!hapticEnabled() || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* alcuni browser la bloccano senza un tocco recente */
  }
}
