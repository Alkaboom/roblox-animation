// Acting layer: everything that makes a character "alive" without hand-keying each shot.
// Voice loudness drives mouth swaps + head nods; emotions change on a schedule (~1-1.5 s); blinks every 2-4 s;
// gestures ease in snappily like Roblox keyframe anims; idle breathing/sway never stops.
import { applyPose } from './character.js';

let ENV = { rate: 100, env: [] };
export async function loadEnv(name) { ENV = await (await fetch(`/web/data/${name}_env.json`)).json(); }
export function env(t) { const i = Math.floor(t * ENV.rate); return ENV.env[Math.max(0, Math.min(ENV.env.length - 1, i))] || 0; }
function envSmooth(t, w = 0.08) { let s = 0, n = 0; for (let d = -w; d <= w; d += 0.01) { s += env(t + d); n++; } return s / n; }

const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise1(t, seed = 0) { const i = Math.floor(t), f = t - i, a = hash(i + seed * 97), b = hash(i + 1 + seed * 97); return (a + (b - a) * ss(f)) * 2 - 1; }

export const POSES = {
  idle:     { armR: [0, 0.02], armL: [0, 0.02] },
  point:    { armR: [-1.55, 0.05], armL: [0.1, 0.1], torsoY: -0.15, headY: 0.05 },
  pointUp:  { armR: [-2.9, 0.1], armL: [0, 0.1] },
  wave:     { armR: [-0.2, 2.5], armL: [0, 0.1] },
  shrug:    { armR: [-0.5, 0.55], armL: [-0.5, 0.55], headZ: 0.12, torsoX: 0.03 },
  armsUp:   { armR: [-0.3, 2.7], armL: [-0.3, 2.7], headX: -0.15, bob: 0.15 },
  explain:  { armR: [-1.0, 0.25], armL: [-0.45, 0.15], torsoY: 0.08 },
  hold:     { armR: [-1.5, 0.0], armL: [0, 0.02] },
  explainL: { armL: [-1.0, 0.25], armR: [-0.45, 0.15], torsoY: -0.08 },
  present:  { armR: [-0.9, 0.75], armL: [-0.9, 0.75], torsoX: -0.04 },
  headGrab: { armR: [-2.7, 0.55], armL: [-2.7, 0.55], headX: 0.1 },
  facepalm: { armR: [-2.3, -0.15, 0.4], armL: [0, 0.1], headX: 0.25 },
  fist:     { armR: [-2.2, 0.2], armL: [0, 0.1], torsoX: -0.06 },
  recoil:   { armR: [-0.7, 0.6], armL: [-0.7, 0.6], torsoX: 0.18, headX: -0.2 },
  lean:     { torsoX: -0.12, headX: 0.08, armR: [0.2, 0.05], armL: [0.2, 0.05] },
  hips:     { armR: [0.1, 0.55, -0.6], armL: [0.1, 0.55, -0.6] },
  think:    { armR: [-2.0, -0.3, 0.6], armL: [-0.6, -0.25, -0.4], headZ: 0.15, headY: -0.1 },
  flail:    { armR: [-0.2, 2.2], armL: [-0.2, 2.6], legR: 0.5, legL: -0.4 },
  dead:     { armR: [-0.1, 1.4], armL: [-0.1, 1.4] },
};
const KEYS = ['hipY', 'hipX', 'hipZ', 'torsoX', 'torsoY', 'torsoZ', 'headX', 'headY', 'headZ', 'legR', 'legL', 'legRz', 'legLz', 'bob'];
function lerpPose(a, b, k) {
  const o = {};
  for (const key of KEYS) o[key] = (a[key] || 0) + ((b[key] || 0) - (a[key] || 0)) * k;
  for (const key of ['armR', 'armL']) { const x = a[key] || [0, 0, 0], y = b[key] || [0, 0, 0]; o[key] = [0, 1, 2].map(i => (x[i] || 0) + ((y[i] || 0) - (x[i] || 0)) * k); }
  return o;
}
function addPose(a, b, k = 1) { const o = { ...a }; for (const key of KEYS) o[key] = (a[key] || 0) + (b[key] || 0) * k; for (const key of ['armR', 'armL']) { const x = a[key] || [0, 0, 0], y = b[key] || [0, 0, 0]; o[key] = [0, 1, 2].map(i => (x[i] || 0) + (y[i] || 0) * k); } return o; }

// script for one actor: { talk:[t0,t1] ranges, emos:[[t,emo]], gestures:[[t,pose,dur]], base:'idle', walk:[[t0,t1,speed]], look:[[t, dir]] , seed }
export function act(ch, s, t) {
  const seed = s.seed || 1;
  // ---------- body ----------
  let pose = { ...POSES[s.base || 'idle'] };
  for (const [t0, name, dur = 0.9] of s.gestures || []) {
    const kin = ss((t - t0) / 0.14), kout = 1 - ss((t - t0 - dur) / 0.25), k = Math.min(kin, kout);
    if (k > 0) pose = lerpPose(pose, POSES[name], k);
  }
  const talking = (s.talk || []).some(([a, b]) => t >= a && t <= b);
  const e = talking ? envSmooth(t) : 0;
  // Heads: Roblox's default animations keep the head locked to the torso, and Gneef's non-speaking characters
  // (walkers, jumpers, bystanders) show no head wobble at 30 fps (r10). Only a SPEAKING character's head moves:
  // nods on voice energy, turns and tilts. Idle keeps a barely-there drift and breathing.
  const nod = talking ? (envSmooth(t, 0.05) - envSmooth(t - 0.12, 0.05)) * 0.9 : 0;
  const walking = (s.walk || []).some(([a, b]) => t >= a && t <= b), still = walking ? 0 : 1;
  pose = addPose(pose, {
    headX: nod + noise1(t * 1.3, seed) * (talking ? 0.06 : 0.015 * still) + (talking ? 0.04 : 0),
    headY: noise1(t * 0.7, seed + 3) * (talking ? 0.22 : 0.025 * still),
    headZ: noise1(t * 0.9, seed + 7) * (talking ? 0.1 : 0.015 * still),
    torsoX: noise1(t * 0.6, seed + 11) * (talking ? 0.03 : 0.01) + e * 0.03,
    torsoY: noise1(t * 0.5, seed + 13) * (talking ? 0.08 : 0.01),
    torsoZ: noise1(t * 0.8, seed + 17) * (talking ? 0.03 : 0.006),
    bob: Math.sin(t * 2.4 + seed) * 0.02 * still + (talking ? e * 0.05 : 0),
    armR: [noise1(t * 1.1, seed + 19) * (talking ? 0.14 : 0.02 * still), 0], armL: [noise1(t * 1.1, seed + 23) * (talking ? 0.14 : 0.02 * still), 0],
  });
  // Roblox R6 walk: stiff limbs swinging from shoulder/hip, ~+-0.8 rad, arms opposite legs, a small step bob
  for (const [t0, t1, sp = 1] of s.walk || []) if (t >= t0 && t <= t1) {
    const ph = (t - t0) * 7 * sp, a = Math.sin(ph) * 0.8;
    pose = addPose(pose, { legR: a, legL: -a, armR: [-a * 0.95, 0], armL: [a * 0.95, 0], bob: Math.abs(Math.cos(ph)) * 0.1 });
  }
  for (const [t0, t1, sp = 1] of s.jump || []) if (t >= t0 && t <= t1) pose = addPose(pose, { legR: -0.4, legL: 0.3, armR: [-0.2, 0.6 + Math.sin(t * 20) * 0.2], armL: [-0.2, 0.6 - Math.sin(t * 20) * 0.2] });
  applyPose(ch, pose);
  // ---------- face ----------
  let emo = 'neutral'; for (const [t0, em] of s.emos || []) if (t >= t0) emo = em;
  // mouth: quantised to ~8 swaps/s max like Gneef's decal swaps; thresholds on loudness. A `mouth` schedule
  // [[t, 0|1|2]] holds a fixed mouth state instead (characters reacting under voice-over, e.g. a held "o", r9)
  const q = Math.floor(t * 8) / 8, eq = talking ? envSmooth(q, 0.04) : 0;
  let open = eq > 0.62 ? 2 : eq > 0.3 ? 1 : 0;
  if (s.mouth) for (const [t0, o] of s.mouth) if (t >= t0) open = o;
  // blinks every 2-4 s (none during shock/joy closed eyes)
  let blink = false; let tb = hash(seed) * 2; let i = 0;
  while (tb < t + 0.2 && i < 99) { if (t >= tb && t < tb + 0.11) blink = true; tb += 2 + hash(seed * 7 + i++) * 2; }
  let look = 0; for (const [t0, d] of s.look || []) if (t >= t0) look = d;
  ch.setFace(emo, open, blink, look);
}
