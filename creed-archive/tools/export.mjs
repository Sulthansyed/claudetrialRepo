// timeline.js + voice/out (dur.json, words.json) → out/timeline.json (for film.js and mix.py) and out/cues.json (subtitles)
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = await import(pathToFileURL(path.join(HERE, 'timeline.js')));
const dur = JSON.parse(fs.readFileSync(path.join(HERE, 'voice/out/dur.json')));
const words = JSON.parse(fs.readFileSync(path.join(HERE, 'voice/out/words.json')));
const vt = Object.fromEntries(T.VOICE.map(v => [v.id, v.t]));
const wt = (id, i, which = 'start') => vt[id] + Math.max(0, words[id][i][which === 'start' ? 1 : 2]);
const HIT = { ...T.HIT };
for (const [k, id, i, w] of T.WORDHITS) HIT[k] = +wt(id, i, w).toFixed(3);
const voice = T.VOICE.map(v => ({ id: v.id, t: v.t, dur: dur[v.id], end: +(v.t + dur[v.id]).toFixed(3) }));
// captions: chunk i runs from its first word to the next chunk's first word (last: line end + 0.35)
const cues = [];
for (const v of voice) {
  const ch = T.CAPS[v.id];
  ch.forEach(([text, at], j) => {
    const t0 = j === 0 ? v.t : wt(v.id, at);
    const t1 = j + 1 < ch.length ? wt(v.id, ch[j + 1][1]) : v.end + 0.35;
    cues.push({ t0: +t0.toFixed(3), t1: +t1.toFixed(3), text, line: v.id });
  });
}
// enforce reading holds: each cue ≥ 1.0 s on screen by borrowing from the gap before the next line, never overlapping
for (let i = 0; i < cues.length; i++) {
  const nx = cues[i + 1];
  const want = Math.max(cues[i].t1, cues[i].t0 + 1.0);
  cues[i].t1 = +Math.min(want, nx ? nx.t0 : T.DUR).toFixed(3);
}
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
fs.writeFileSync(path.join(HERE, 'out/timeline.json'), JSON.stringify({ bpm: T.BPM, beat: T.BEAT, dur: T.DUR, hit: HIT, voice, cues }, null, 1));
fs.writeFileSync(path.join(HERE, 'out/cues.json'), JSON.stringify(cues.map(({ t0, t1, text }) => ({ t0, t1, text })), null, 1));
const last = voice[voice.length - 1];
console.log('voice ends', last.end, 'of', T.DUR, '| cues', cues.length);
for (let i = 1; i < voice.length; i++) if (voice[i].t < voice[i - 1].end + 0.15) console.log('OVERLAP', voice[i - 1].id, voice[i].id);
console.log(JSON.stringify(HIT));
