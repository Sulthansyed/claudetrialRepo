"""Score, foley, beds and voice for "Est. 1760?" (Creed) -> out/mix.wav (+ out/stems/).
Reads out/timeline.json (tools/export.mjs), events.json (core/render/events.mjs) and voice/out/*.wav.
Score: 84 BPM, D minor turning to F major. Felt piano (Salamander), strings (VSCO 2 CE), glass and bowed
vibraphone (VCSL) for the loupe and the readings. Foley: ballast hum, the loupe on glass, paper glides,
rubber stamps, ruler ticks, the switch-off."""
import sys, os, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, thump, brown, limit

TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
EVS = json.load(open(os.path.join(HERE, 'events.json')))['ev']
H, BEAT, DUR = TL['hit'], TL['beat'], TL['dur']
N = int((DUR + 0.5) * SR)
S.seed(23)
st = lambda: np.zeros((N, 2), np.float32)
music, foley, beds, voice = st(), st(), st(), st()
b = lambda n: n * BEAT
tt = np.arange(N) / SR
def seg(t, a, c): return np.clip((t - a) / (c - a), 0, 1)

# ---------------- score ----------------
EV = []
def P(t, pitch, dur, vel, pan=0.0, inst='piano', gain=1.0): EV.append((t, inst, pitch, dur, vel, pan, gain))
def STR(t, pitch, dur, vel, pan, inst, attack=.8, release=.6): EV.append(dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, attack=attack, release=release))

CH = {'Dm': ['D3', 'A3', 'D4', 'F4', 'A4'], 'Bb': ['Bb2', 'F3', 'Bb3', 'D4', 'F4'], 'F': ['F2', 'C3', 'F3', 'A3', 'C4'],
      'C': ['C3', 'G3', 'C4', 'E4', 'G4'], 'Gm': ['G2', 'D3', 'G3', 'Bb3', 'D4'], 'A': ['A2', 'E3', 'A3', 'C#4', 'E4'],
      'Fhi': ['F3', 'C4', 'F4', 'A4', 'C5'], 'Chi': ['C4', 'G4', 'C5', 'E5'], 'Dmhi': ['D4', 'A4', 'D5', 'F5'], 'Bbhi': ['Bb3', 'F4', 'Bb4', 'D5']}
def arp(t0, ch, beats, step=1.0, vel=.32, pan=0.0, pat=(0, 2, 3, 2)):
    n = int(beats / step)
    for i in range(n):
        p = CH[ch][pat[i % len(pat)] % len(CH[ch])]
        P(t0 + i * b(step), p, b(step) * 1.8, vel * (1.1 if i % 4 == 0 else .92), pan + .12 * ((i % 2) * 2 - 1))

# A. the legend (0 – 12.1): quarter-note broken chords, D minor, soft, a glass ring on each loupe landing
P(0.0, 'D2', 4.0, .40); P(0.0, 'A5', 3.0, .38, .2, 'glass', .7)
for i, ch in enumerate(['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A']):
    t0 = b(2 + 4 * i) - 0.0
    if t0 > H['liftE'] + 0.3: break
    arp(t0, ch, 4, 1.0, .30)
for k, n in (('dropV', 'F5'), ('dropE', 'A5')): P(H[k], n, 2.5, .40, .25, 'glass', .7)
# C. pull back: one low chord, then hush
for p in ['D2', 'A2', 'D3', 'F3']: P(H['pullTop'] + .1, p, 2.4, .34)
STR(H['pullTop'], 'D3', H['hush'] - H['pullTop'], .26, -.3, 'cellos', 1.0, .3)

# B. the archive (dropH – liftI): strings enter, piano pulse in eighths
T0 = H['dropH']
P(T0, 'D2', 3.0, .55); P(T0, 'D6', 2.5, .5, .2, 'glass', .8)
STR(T0, 'D3', H['liftI'] - T0, .34, -.35, 'cellos', 1.6, .8)
STR(T0, 'A3', H['liftI'] - T0, .28, .3, 'violas', 2.0, .8)
P(H['develop'], 'A5', 3.0, .42, .3, 'vibraphone_bowed', .8)
for i, ch in enumerate(['Dm', 'Gm', 'Bb', 'A', 'Dm', 'Gm', 'Bb', 'A']):
    t0 = T0 + b(2) + i * b(2)
    if t0 > H['liftI'] - b(1): break
    arp(t0, ch, 2, .5, .26, -.1, (1, 2, 3, 4))
P(H['year1902'], 'F5', 2.0, .42, -.2, 'glass', .7)
P(H['address'], 'A5', 2.0, .42, .2, 'glass', .7)
P(H['clothes'], 'D5', 2.5, .40, 0, 'glass', .7)

# absence (liftI – ruler): a held bowed tone, nothing else
STR(H['liftI'] + .3, 'D5', H['ruler'] - .8 - H['liftI'], .30, .1, 'vibraphone_bowed', 1.2, .4)
P(H['c1970'], 'D3', 3.0, .36); P(H['c1970'], 'A3', 3.0, .3)

# D. the documented rise (ruler – pullAll): F major, quarter pulse, register climbs
prog = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C', 'Fhi', 'Chi', 'Dmhi', 'Bbhi', 'Fhi', 'Chi', 'Bbhi', 'Chi']
for i, ch in enumerate(prog):
    t0 = H['ruler'] + i * b(2)
    if t0 > H['pullAll'] - b(1): break
    arp(t0, ch, 2, .5 if i >= 6 else 1.0, .27 + .008 * i, .05, (0, 2, 3, 4) if i >= 6 else (0, 2))
STR(H['y1979'], 'F3', H['pullAll'] - H['y1979'], .30, -.35, 'cellos', 1.5, .8)
STR(H['y2010'], 'C4', H['pullAll'] - H['y2010'], .26, .3, 'violas', 1.5, .8)
STR(H['y2023'], 'A4', H['pullAll'] - H['y2023'], .24, .4, 'violins', 1.5, .8)
for k, n in (('y1979', 'C6'), ('y2010', 'F6'), ('y2023', 'A5'), ('bn', 'C6')): P(H[k], n, 2.0, .45, .2, 'glass', .75)
P(H['bn'], 'F2', 3.0, .55); P(H['bn'], 'C3', 3.0, .45)

# E. the index and the question: an open Bb(add9), then only the glass tail after the lights go off
for p in ['Bb2', 'F3', 'C4', 'D4', 'F4']: P(H['pullAll'] + .2, p, 5.0, .38)
STR(H['pullAll'] + .2, 'Bb2', H['lightsOff'] - H['pullAll'], .28, -.3, 'cellos', 1.0, 1.2)
STR(H['pullAll'] + .2, 'F3', H['lightsOff'] - H['pullAll'], .24, .2, 'violas', 1.0, 1.2)
STR(H['pullAll'] + .2, 'D4', H['lightsOff'] - H['pullAll'], .22, .4, 'violins', 1.0, 1.2)
for i, n in enumerate(['F4', 'A4', 'C5', 'D5']): P(H['index'] + .3 + i * b(1), n, b(1.8), .30, .15 * (i % 2 * 2 - 1))
P(H['lightsOff'] + .05, 'D6', 3.5, .5, 0, 'glass', .7)
P(H['lightsOff'] + .05, 'D2', 3.0, .35)

mus = S.render(EV, dur=DUR + 0.5, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=.5, mix=.22)
gate = np.ones(N)
for a, c_ in [(H['hush'], H['dropH'] - 0.01), (H['ruler'] - 0.85, H['ruler'] - 0.01)]:     # the two silences
    gate *= 1 - (seg(tt, a, a + 0.15) * (1 - seg(tt, c_, c_ + 0.005)))
music += (mus * gate[:, None]).astype(np.float32)

# ---------------- foley ----------------
def glass_tap(v=1.0, pitch=1.0):
    d = .5; x = clack(1.6 * pitch, v); x = np.pad(x, (0, int(d * SR) - len(x)))
    ring_ = sum(a * np.sin(2 * np.pi * f * pitch * t_(d)) * env_exp(d, tau) for f, a, tau in [(3150, .25, .09), (5230, .15, .05), (1870, .12, .12)])
    return norm(x * .8 + ring_ * .5) * v
def paper(d=.45, v=1.0):
    x = bp(noise(d), 1800, 7000) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 1.5
    return norm(x) * v
def tick(v=1.0, f=2200):
    d = .05; x = bp(noise(d), 2500, 9000) * env_exp(d, .003) + np.sin(2 * np.pi * f * t_(d)) * env_exp(d, .006) * .4
    return norm(x) * v
def stamp(v=1.0):
    d = .25; x = lp(noise(d), 1200) * env_exp(d, .02) + np.sin(2 * np.pi * 110 * t_(d)) * env_exp(d, .05) * .8
    return norm(x) * v
def switch(v=1.0):
    d = .3; x = hp(noise(d), 600) * env_exp(d, .01) + np.sin(2 * np.pi * 180 * t_(d)) * env_exp(d, .04) * .6
    return norm(x) * v
def swell(d=.8, v=1.0):
    return norm(lp(noise(d), 900) * np.linspace(0, 1, int(round(d * SR))) ** 2) * v

for e in EVS:
    t, ty = e['t'], e['type']
    if ty == 'drop': add(foley, glass_tap(1.0), t - .02, .6, .1)
    elif ty == 'lift': add(foley, glass_tap(.45, 1.2), t + .05, .22, .1); add(foley, whoosh(.35, .5), t, .18, -.2)
    elif ty == 'glide': add(foley, paper(min(1.2, max(.4, e['dur'] * .6)), .7), t, .2, -.25)
    elif ty == 'develop': add(foley, swell(.9, .9), t - .05, .3, 0)
    elif ty == 'line': add(foley, paper(1.0, .8), t, .24, .25)
    elif ty == 'stamp': add(foley, stamp(1.0), t, .55, .15); add(foley, paper(.2, .6), t, .15, .15)
    elif ty == 'record': add(foley, tick(.9, 2600), t, .3, .2); add(foley, paper(.4, .6), t + .05, .18, .2)
    elif ty == 'rtick': add(foley, tick(.7 if e.get('big') else .45), t, .22 if e.get('big') else .14, -.2)
    elif ty == 'tick': add(foley, tick(.6), t, .22, .3)
    elif ty == 'off': add(foley, switch(1.0), t, .6, 0)
add(foley, tick(.8, 2600), H['price'], .25, .2); add(foley, paper(.4, .6), H['price'] + .05, .16, .2)

# ---------------- beds ----------------
hum = sum(a * np.sin(2 * np.pi * f * tt + p) for f, a, p in [(100, .5, 0), (200, .35, 1), (300, .2, 2), (400, .12, 3), (1200, .03, 0)])
hum = hum * (1 + .1 * np.sin(2 * np.pi * .7 * tt)) + bp(noise(DUR + .5)[:N], 3000, 8000) * .05
on = 1 - seg(tt, H['lightsOff'], H['lightsOff'] + .3)
room = lp(brown(DUR + .5)[:N], 400)
bed = hum * on * .06 + norm(room) * .02
beds[:, 0] += bed.astype(np.float32); beds[:, 1] += np.roll(bed, 300).astype(np.float32)

# ---------------- voice ----------------
for v in TL['voice']:
    x, sr = sf.read(os.path.join(HERE, 'voice', 'out', v['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = compress(x / max(1e-6, np.abs(x).max()) * .9, thr=.22, ratio=3.0)
    x = hp(x, 70)
    add(voice, x.astype(np.float32), v['t'], 1.0, 0)

# ---------------- mix ----------------
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
vo = voice.mean(1); env = np.convolve(np.abs(vo) > .02, np.ones(int(.25 * SR)) / (.25 * SR), 'same'); env = np.clip(env * 3, 0, 1)
duck = 1 - 0.45 * env
vr = rms(voice[np.abs(voice).max(1) > .01])
music *= (vr / rms(music[np.abs(music).max(1) > .005])) * 10 ** (-10 / 20)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(rms(foley[np.abs(foley).max(1) > .01]), 1e-6)) * 10 ** (-9 / 20)
beds *= (vr / max(rms(beds[np.abs(beds).max(1) > .002]), 1e-6)) * 10 ** (-24 / 20)
from scipy.signal import butter, sosfilt
hpf = butter(4, 38, 'high', fs=SR, output='sos')
for x in (music, foley, beds): x[:] = sosfilt(hpf, x, axis=0)
mix = music + foley + beds + voice
pk0 = np.abs(mix).max(); ceil = min(pk0, rms(mix) * 10 ** (11.5 / 20))
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], 1).astype(np.float32)
peak = np.abs(mix).max(); mix *= .89 / peak
os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for nm, x in (('music', music), ('foley', foley), ('beds', beds), ('voice', voice)):
    sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), (x / peak * .89).astype(np.float32), SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix written', round(len(mix) / SR, 2), 's; peak', round(float(peak), 3))
open(os.path.join(HERE, 'out', 'instruments_credits.txt'), 'w').write('\n'.join(S.credits(sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in EV}))))
