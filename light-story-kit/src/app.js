import { createPlayer } from './main.js';

const NOTES = {
  'S1': 'Low follow cam behind the hero, string rising out of frame. Sets the rule of the world in one picture.',
  'S2': 'Whip-tilt up the string into the sky on “goes all the way up”. Motion matches the words.',
  'S3': 'Front two-shot. Friend talks (mouth swaps every ~0.11s), hero looks up, then over.',
  'S4': 'Wide from behind, both walking. Townsfolk with strings fill the street.',
  'S5': 'Insert: clock ticks to 9:00. Hard cut to night, bloom on the face.',
  'S6': 'The pull. Strings snap tight, sparks, mist puffs, bodies yanked and flailing.',
  'S7': 'Payoff: lowered gently into bed, face swaps to sleep, string fades.',
};

const fmt = (t) => { const s = Math.floor(t), f = Math.floor((t - s) * 30); return `00:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`; };

async function boot() {
  const RENDER = new URLSearchParams(location.search).has('render');
  try { await document.fonts.load('700 96px Caption'); } catch (e) { /* fallback font */ }
  const canvas = document.getElementById('stage');
  const status = document.getElementById('status');
  let p;
  try {
    const qs = new URLSearchParams(location.search);
    p = await createPlayer(canvas, { scale: RENDER ? parseFloat(qs.get('scale') || '1') : 0.5, story: qs.has('story') || window.__STORY === true });
  } catch (e) {
    if (status) status.textContent = 'WebGL failed to start: ' + e.message;
    throw e;
  }
  window.__player = p;
  if (RENDER) {
    window.__frame = (T) => { p.renderAt(T); return canvas.toDataURL('image/jpeg', 0.93); };
    window.__duration = p.duration; window.__ready = true;
    return;
  }

  const playBtn = document.getElementById('play');
  const scrub = document.getElementById('scrub');
  const tc = document.getElementById('tc');
  const list = document.getElementById('shots');
  const q = document.getElementById('quality');
  const capT = document.getElementById('captions');
  const fxT = document.getElementById('fx');
  scrub.max = p.duration;

  const items = p.shots.map((s) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    const code = s.name.includes('·') ? s.name.split(' ')[0] : String(p.shots.indexOf(s) + 1).padStart(2, '0');
    const nm = s.name.includes('·') ? s.name.split('· ')[1] : s.name;
    b.innerHTML = `<span class="sc">${code}</span><span class="sn">${nm}</span><span class="st">${s.t0.toFixed(2)}–${s.t1.toFixed(2)}s</span><span class="sd">${(window.__NOTES || NOTES)[code] || ''}</span>`;
    b.addEventListener('click', () => { T = s.t0 + 0.001; playing = true; sync(); });
    li.appendChild(b); list.appendChild(li); return li;
  });

  const audio = document.getElementById('mixaudio');
  let T = 0, playing = !audio, last = performance.now(), dirty = true;
  const syncAudio = () => { if (!audio) return; try { if (Math.abs(audio.currentTime - T) > 0.08) audio.currentTime = T; if (playing) audio.play().catch(() => {}); else audio.pause(); } catch (e) {} };
  const sync = () => { playBtn.textContent = playing ? 'Pause' : 'Play'; playBtn.setAttribute('aria-pressed', String(!playing)); dirty = true; syncAudio(); };
  playBtn.addEventListener('click', () => { playing = !playing; sync(); });
  scrub.addEventListener('input', () => { T = parseFloat(scrub.value); playing = false; sync(); });
  q.addEventListener('change', () => { p.setScale(parseFloat(q.value)); dirty = true; });
  capT.addEventListener('change', () => { p.opts.captions = capT.checked; dirty = true; });
  fxT.addEventListener('change', () => { p.opts.fx = fxT.checked; dirty = true; });
  window.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); playing = !playing; sync(); } });

  // ---- Save as video: records the live canvas (+ sound) in real time, then downloads it ----
  const recBtn = document.getElementById('record');
  const recAudio = document.getElementById('recaudio');
  let recorder = null, recActx = null, recDest = null;
  if (recBtn) recBtn.addEventListener('click', async () => {
    if (recorder) return;
    const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
    const mime = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!mime) { recBtn.textContent = 'Recording not supported in this browser'; return; }
    q.value = '1'; p.setScale(1);
    const stream = canvas.captureStream(30);
    if (audio && (!recAudio || recAudio.checked)) {
      if (!recActx) { recActx = new AudioContext(); const src = recActx.createMediaElementSource(audio); recDest = recActx.createMediaStreamDestination(); src.connect(recDest); src.connect(recActx.destination); }
      await recActx.resume();
      recDest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    }
    const chunks = [];
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16_000_000 });
    recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Everyone_Has_A_Light${recAudio && !recAudio.checked ? '_NO_AUDIO' : ''}.${ext}`;
      document.body.appendChild(link); link.click();
      recBtn.textContent = 'Saved — check Downloads'; recorder = null;
      stream.getTracks().forEach(t => t.stop());
    };
    T = 0; playing = true; sync();
    if (audio) { audio.currentTime = 0; audio.muted = !!(recAudio && !recAudio.checked); }
    recorder.start(1000);
    recBtn.textContent = 'Recording… keep this tab open';
    const check = setInterval(() => { if (T >= p.duration - 0.1 || !playing) { clearInterval(check); playing = false; sync(); if (audio) audio.muted = false; recorder && recorder.stop(); } }, 50);
  });

  // ---- auto-record mode (file opened with window.__AUTOREC): warm up every shot, then record silently & download ----
  if (window.__AUTOREC) {
    status.hidden = false; status.textContent = 'Preparing all 31 shots…';
    q.value = '1'; p.setScale(1); p.opts.captions = true;
    for (const s of p.shots) { p.renderAt((s.t0 + s.t1) / 2); await new Promise(r => setTimeout(r, 30)); }
    p.renderAt(0); status.hidden = true;
    const mime = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const stream = canvas.captureStream(30);
    const chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 20_000_000 });
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob);
      link.download = 'Everyone_Has_A_Light_capture.' + (mime.includes('mp4') ? 'mp4' : 'webm');
      document.body.appendChild(link); link.click();
      status.hidden = false; status.textContent = 'Saved to Downloads ✓ — you can close this tab';
    };
    rec.start(1000);
    const t0 = performance.now();
    const step = () => {
      const T2 = (performance.now() - t0) / 1000;
      p.renderAt(Math.min(T2, p.duration - 0.01));
      if (T2 < p.duration + 0.3) requestAnimationFrame(step); else rec.stop();
    };
    requestAnimationFrame(step);
    return;
  }

  status.hidden = true;
  sync();
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (playing) {
      if (audio && !audio.paused) T = audio.currentTime; else T += dt;
      if (T >= p.duration - 0.02) { if (recorder) { T = p.duration - 0.05; } else { T = 0; syncAudio(); } }
      dirty = true;
    }
    if (dirty) {
      const st = p.renderAt(T);
      scrub.value = T; tc.textContent = fmt(T);
      items.forEach((li, i) => li.classList.toggle('on', p.shots[i] === st.shot));
      dirty = false;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
boot();
