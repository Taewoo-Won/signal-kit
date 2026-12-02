// Shared player: vibration, tone and light for any pattern. Used by both apps.
import { toVibrate, toTones, toFrames, total, safeFlashes } from './signal.js';
export const canVibrate = () => 'vibrate' in navigator;
let ac, flash, timers = [], voices = [];
// Stop whatever is still playing, so rapid taps never stack rhythms on top of each other.
export function stopAll() {
  timers.forEach(clearTimeout); timers = [];
  voices.forEach(o => { try { o.stop(); } catch (e) {} }); voices = [];
  if (canVibrate()) navigator.vibrate(0);
  if (flash) flash.style.opacity = 0;
}
export function play(p, { vibrate = true, tone = true, light = false } = {}) {
  stopAll();
  if (vibrate && canVibrate()) navigator.vibrate(toVibrate(p));
  if (tone) {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t0 = ac.currentTime + 0.05;
    toTones(p).forEach(t => {
      const o = ac.createOscillator(), g = ac.createGain(), a = t0 + t.start / 1000, z = t0 + (t.start + t.dur) / 1000;
      o.frequency.value = t.freq; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.3, a + 0.01); g.gain.setValueAtTime(0.3, z - 0.01); g.gain.exponentialRampToValueAtTime(0.0001, z);
      o.start(a); o.stop(z + 0.02); voices.push(o);
    });
  }
  if (light) {
    if (!flash) { flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#ece4d2;pointer-events:none;opacity:0'; document.body.append(flash); }
    // Full-screen flashes only at a photosensitivity-safe rate (≤ 3 per second, WCAG 2.3.1); faster rhythms light a
    // small low-contrast bar instead. Reduced-motion users always get the bar.
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const full = !calm && safeFlashes(p);
    flash.style.inset = full ? '0' : 'auto 0 0 0'; flash.style.height = full ? '' : '10px'; flash.style.opacity = 0;
    toFrames(p).forEach(f => timers.push(setTimeout(() => { flash.style.opacity = f.on ? (full ? 1 : 0.6) : 0; }, f.start)));
    timers.push(setTimeout(() => { flash.style.opacity = 0; }, total(p)));
  }
}
// Bone-shaped waveform on a shared time scale T (ms), so signals in one kit can be compared by eye.
export function wave(p, T) {
  let x = 0, d = '';
  p.pulses.forEach((v, i) => { const w = v / T * 100; if (i % 2 === 0) d += `<rect x="${x}%" y="4" width="${w}%" height="14" rx="7" fill="currentColor"/>`; x += w; });
  return `<svg class="wave" aria-hidden="true">${d}</svg>`;
}
// Mode switches (vibrate / tone / light) with an automatic fallback on devices that cannot vibrate.
export function modes(el) {
  el.innerHTML = '<label><input type="checkbox" data-m="vibrate" checked> vibrate</label><label><input type="checkbox" data-m="tone" checked> tone</label><label><input type="checkbox" data-m="light"> light</label><span class="note"></span>';
  if (!canVibrate()) { const v = el.querySelector('[data-m=vibrate]'); v.checked = false; v.disabled = true; el.querySelector('.note').textContent = 'this device cannot vibrate — tone (or light) carries the same rhythm'; }
  return () => Object.fromEntries([...el.querySelectorAll('input')].map(i => [i.dataset.m, i.checked]));
}
