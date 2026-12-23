#!/usr/bin/env python3
"""Cuts the game's sound files (data/snd/*.mp3 and src/audio/bank-data.js) out of the raw recordings.

  python3 -I tools/pack_sound.py <clips folder> <instruments folder> <ffmpeg> [campus | orchestra | worlds]

With a part named only that part's files are made anew (campus: move, world, wet; orchestra: orch, keys; worlds: worlds,
the instruments and sounds of the big worlds); the others stay as they are, and their raw recordings are not needed.

Raw recordings are not in the repository (260 MB); data/snd/CREDITS.txt lists every one and where it came from, all CC0:
FSD50K's clips by their Freesound number (<clips>/181137.wav), VSCO 2 CE / VCSL by file name (<instruments>/KSHarp_D2_mf.wav).

Every slice is levelled to the same loudness (REF, by BS.1770's K weighting), so the game can say how loud a sound is in
LUFS and mean it (src/audio/mixer.js). Each file starts with a click that tells the game where its slices are: decoders
disagree about the silence an mp3 begins with. Loops are cut with a run-up as long as their crossfade; the game makes the
seam after decoding (src/audio/bank.js), where the codec cannot spoil it.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfiltfilt, lfilter, stft, istft

CLIPS, INST, FFMPEG = sys.argv[1:4]; ONLY = sys.argv[4] if len(sys.argv) > 4 else ''
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'snd')
SR, REF, GAP, HEAD = 32000, -20.0, 0.06, 0.25
rng = np.random.default_rng(29)
used = []

def read(folder, name):
    used.append((folder, name))
    sr, d = wavfile.read(os.path.join(folder, f'{name}.wav'))
    d = d.astype(np.float64) / {'int16': 32768., 'int32': 2147483648.}.get(str(d.dtype), 1.)
    if d.ndim > 1: d = d.mean(1)
    g = np.gcd(sr, SR); return resample_poly(d, SR // g, sr // g)
clip = lambda i: read(CLIPS, str(i))
note = lambda n: read(INST, n)
cut = lambda d, a, b: d[int(a * SR):int(b * SR)].copy()
hp = lambda d, f: sosfiltfilt(butter(2, f, 'hp', fs=SR, output='sos'), d)
lp = lambda d, f: sosfiltfilt(butter(2, f, 'lp', fs=SR, output='sos'), d)
db = lambda x: 20 * np.log10(np.maximum(x, 1e-9))

def loudness(d):   # the loudest 0.4 s (momentary), or all of it when shorter, mono played on both sides
    x = resample_poly(d, 3, 2)
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x)
    x = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x) ** 2
    n = 19200
    if len(x) < n: x = np.pad(x, (0, n - len(x)))
    c = np.cumsum(np.insert(x, 0, 0)); return -0.691 + 10 * np.log10(2 * (c[n:] - c[:-n]).max() / n + 1e-12)

def fade(d, a=0.002, b=0.02):
    n, m = min(len(d) // 3, int(a * SR)), min(len(d) // 2, int(b * SR)); d[:n] *= np.linspace(0, 1, n); d[-m:] *= np.linspace(1, 0, m) ** 2; return d

def env(d, h=0.005):
    k = int(SR * h); n = len(d) // k; return np.sqrt((d[:n * k].reshape(n, k) ** 2).mean(1) + 1e-20)

def hits(d, n, a, b, length, gap=0.2, pre=0.008):
    """the n most alike hits between a and b seconds: the ones nearest the median loudness, each from its own start"""
    e = env(d); i0, i1, g = int(a / .005), min(len(e), int(b / .005)), int(gap / .005); found = []
    order = sorted(range(i0, i1), key=lambda i: -e[i])
    for i in order:
        if all(abs(i - j) > g for j in found): found.append(i)
        if len(found) >= n * 3: break
    out = []
    for i in found:
        j = i
        while j > i0 and e[j - 1] > e[i] * .12 and i - j < 14: j -= 1
        s = cut(d, max(0, j * .005 - pre), j * .005 - pre + length)
        if len(s) == int(length * SR) or len(s) > .9 * length * SR: out.append(s)
    L = [loudness(s) for s in out]; m = np.median(L)
    return [fade(s, .002, .06) for _, _, s in sorted((abs(l - m), k, s) for k, (l, s) in enumerate(zip(L, out)))[:n]]

def denoise(d, noise, over=1.6, floor=0.06):
    f, t, N = stft(noise, SR, nperseg=1024); f, t, S = stft(d, SR, nperseg=1024); m = np.abs(N).mean(1, keepdims=True)
    g = np.maximum(1 - over * m / (np.abs(S) + 1e-12), floor); _, y = istft(S * g, SR, nperseg=1024); return y[:len(d)]

def grains(d, sec, size=0.11):
    """a steady texture of any length out of a short steady stretch: overlapping grains from random places in it"""
    n, h = int(size * SR), int(size * SR / 4); out = np.zeros(int(sec * SR) + n); w = np.hanning(n); last = -1
    for i in range(0, int(sec * SR), h):
        k = rng.integers(0, len(d) - n)
        while abs(k - last) < h: k = rng.integers(0, len(d) - n)
        last = k; out[i:i + n] += d[k:k + n] * w
    return out[n // 2:n // 2 + int(sec * SR)]

def level(d, tau=0.6):   # rides the gain so that a loop does not swell each time round
    e = np.sqrt(np.convolve(np.pad(d ** 2, int(tau * SR) // 2, mode='reflect'), np.ones(int(tau * SR)) / int(tau * SR), 'same'))
    e = e[int(tau * SR) // 2:][:len(d)]; return d * (np.median(e) / np.maximum(e, np.median(e) * .15))

def tuned(d, m, inharmonic=False):
    """the note's true pitch as a midi number: the strongest of its first partials, if it is within a quarter tone"""
    x = d[int(.08 * SR):int(1.2 * SR)]; X = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 19)); F = np.fft.rfftfreq(1 << 19, 1 / SR); best = (0, 0)
    for h in ([1] if inharmonic else [1, 2, 3]):
        f0 = 440 * 2 ** ((m - 69) / 12) * h; a = (F > f0 * .975) & (F < f0 * 1.026); i = X[a].argmax()
        if X[a][i] > best[0]: best = (X[a][i], 12 * np.log2(F[a][i] / f0))
    return round(m + float(best[1]) if abs(best[1]) < .35 else m, 2)

S = {}   # file -> [(name, samples, {xf: crossfade, ls: loop start, m: midi note})]
def add(file, name, d, **k): S.setdefault(file, []).append((name, d, k))
def loop(file, name, d, xf=0.35, **k): add(file, name, d, xf=xf, ls=xf, **k)
def many(file, name, L):
    for i, s in enumerate(L): add(file, f'{name}{i}', s)
def norm(x): return x * 10 ** ((REF - loudness(x)) / 20)

# ------------------------------------------------------------------ the orchestra
def held(name, midi, src, t0, sec, xf, att=None, pitched=True, file=None):
    """a held note: from t0 on, looped over its last stretch; the loop's length is the one whose ends fit best"""
    d = hp(note(src), 28); n = int(sec * SR); d = d[int(t0 * SR):int(t0 * SR) + n + SR // 4]; d = level(d, .9) if att is None else d
    x, ls = int(xf * SR), int((xf + (att or 0)) * SR); a = d[ls - x:ls]; best = (-9, n)
    if pitched:
        for e in range(int(n * .8), min(len(d), n + SR // 5)):
            b = d[e - x:e]; c = np.dot(a[::3], b[::3]) / (np.linalg.norm(a[::3]) * np.linalg.norm(b[::3]) + 1e-9)
            if c > best[0]: best = (c, e)
    print(f'  {name}{midi} loop fit {best[0]:.2f} {best[1] / SR:.2f} s'); add(file or 'orch' if file or name in ('str', 'horn', 'tpt', 'low', 'flute') else 'keys', f'{name}{midi}', d[:best[1]], xf=xf, ls=ls / SR, m=tuned(d, midi), eq=round(float(max(0, best[0])), 2))
def struck(file, name, midi, src, sec, t0=0, rel=.25):
    d = note(src); e = env(d); on = max(0, np.argmax(e > e.max() * .1) * .005 - .006); d = cut(d, on + t0, on + t0 + sec); add(file, f'{name}{midi}' if midi > 9 or not name[-1].isdigit() else name, fade(d, .001, rel), **({'m': round(tuned(d, midi + 12, True) - 12, 2) if name == 'tub' else tuned(d, midi, name in ('glock', 'vibe'))} if midi > 9 else {}))   # (a tubular bell sounds an octave under the partial that is measured)
def campus():
    # ------------------------------------------------------------------ what you do: the bike, feet, the suit
    d = clip(262603); loop('move', 'tyre', level(grains(hp(denoise(cut(d, 2.75, 4.2), np.r_[cut(d, .2, 2), cut(d, 5.4, 7.4)]), 90), 2.9)))
    d = clip(395564); loop('move', 'tyreSoft', level(grains(hp(cut(d, 4, 13), 120), 2.4, .16)))
    d = clip(181137); loop('move', 'chain', level(hp(cut(d, 13.6, 17.0), 160)), xf=.25)
    many('move', 'tick', hits(hp(cut(d, 20.5, 25.2), 900), 4, 0, 4.6, .045, .06, .002))
    d = clip(79014); add('move', 'brake', fade(hp(cut(d, 10.0, 11.4), 120), .02, .3))
    many('move', 'bump', hits(clip(267918), 3, 0, 13, .3, 1))
    d = clip(267900); add('move', 'bell', fade(cut(d, .05, 1.35), .001, .4))
    many('move', 'paved', hits(hp(clip(273115), 60), 6, 1, 24, .24))
    many('move', 'street', hits(hp(clip(321543), 60), 3, 1, 12, .24) + hits(hp(clip(429317), 60), 3, .8, 3.4, .24, .18))
    rust = clip(411148); g = hits(hp(clip(278925), 60), 5, 1, 23, .28); r = hits(rust, 5, .1, 2.1, .28, .16)
    many('move', 'grass', [fade(norm(lp(a, 3800)) * .75 + norm(b[:len(a)] if len(b) >= len(a) else np.pad(b, (0, len(a) - len(b)))) * .5) for a, b in zip(g, r)])
    many('move', 'wood', hits(hp(clip(273406), 50), 5, 1, 21, .26))
    many('move', 'hall', hits(hp(clip(272554), 50), 5, 1, 22, .26))
    many('move', 'gravel', hits(hp(clip(401346), 60), 4, 0, 10, .28))
    d = clip(207824); add('move', 'land0', fade(cut(d, .1, .5), .002, .1)); d = clip(187136); add('move', 'land1', fade(cut(d, .33, .66), .002, .1))
    for i, (c, a, b) in enumerate([(60002, .02, .32), (60013, .01, .34), (391952, 0, .34), (60007, .01, .3)]): add('move', f'whoosh{i}', fade(cut(clip(c), a, b), .004, .08))
    add('move', 'snap', fade(cut(clip(402182), .09, .19), .001, .04))
    add('move', 'flap0', fade(cut(clip(389170), .1, .45), .004, .1)); add('move', 'flap1', fade(cut(clip(244978), .05, .33), .004, .1))
    loop('move', 'cloth', level(grains(hp(cut(clip(371717), 8.8, 9.9), 90), 2.0, .2)))
    loop('move', 'air', level(cut(clip(162417), .2, 4.2)), xf=.5)
    add('move', 'door', fade(hp(cut(clip(263033), .85, 2.0), 40), .005, .3))
    # ------------------------------------------------------------------ the campus
    d = clip(3180); loop('world', 'car', level(grains(hp(np.r_[cut(d, 6.05, 6.65)], 45), 3.0, .22)))
    loop('world', 'bus', level(hp(cut(clip(54909), 1, 4.4), 35)), xf=.4)
    d = clip(263116); add('world', 'hiss', fade(hp(cut(d, 2.2, 3.1), 300), .003, .4))
    d = clip(199340); loop('world', 'people', level(hp(cut(d, 11.5, 19.5), 180), 1.2), xf=.8)
    d = clip(371719); loop('world', 'leaves', level(hp(cut(d, 1.5, 8.0), 250), 1.5), xf=1.0)
    d = clip(156969); loop('world', 'fountain', level(hp(cut(d, 3, 7.4), 150)), xf=.5)
    d = clip(184870)
    for i, (a, b) in enumerate([(.45, 2.65), (3.75, 5.9), (7.75, 9.75)]): add('world', f'robin{i}', fade(hp(cut(d, a, b), 1500), .05, .2))
    d = clip(344678)
    for i, (a, b) in enumerate([(.2, 2.1), (6.95, 8.95)]): add('world', f'cardinal{i}', fade(hp(cut(d, a, b), 1400), .03, .2))
    d = clip(57906); add('world', 'jay0', fade(hp(cut(d, .1, .65), 700), .01, .1))
    d = clip(397434); loop('world', 'cheer', level(cut(d, 2, 6.6), 1), xf=.8)
    # ------------------------------------------------------------------ rain and snow
    loop('wet', 'rain', level(cut(clip(323427), .5, 6.0)), xf=.6)
    many('wet', 'snow', hits(hp(clip(187381), 60), 5, .1, 6.4, .34, .3))

def orchestra():
    for m, f, t in [(36, 'susvib_C1_v1_1', 3), (43, 'susvib_G1_v1_1', 1), (50, 'susvib_D2_v1_1', 2.6), (57, 'susvib_A2_v1_1', 1), (62, 'VlnEns_susVib_D3_v1', 3), (69, 'VlnEns_susVib_A3_v1', 2.4), (76, 'VlnEns_susVib_E4_v1', 2.6), (83, 'VlnEns_susVib_B4_v1', 2.6)]: held('str', m, f, t, 2.1, .35)
    for m, f, t in [(46, 'MOHorn_sus_A#1_v2_1', .06), (53, 'MOHorn_sus_F2_v2_1', 0), (60, 'MOHorn_sus_C3_v2_1', .02)]: held('horn', m, f, t, 1.7, .2, .5)
    for m, f in [(60, 'C3'), (67, 'G3'), (74, 'D4'), (81, 'A4')]: held('tpt', m, f'Sum_SHTrumpet_sus_{f}_v1_rr1', 0, 1.3, .15, .4)
    for m, f, t in [(34, 'Tuba3_sus_A#0_v1_rr1_Mid', 0), (41, 'Tuba3_sus_F1_v1_rr1_Mid', .04)]: held('low', m, f, t, 1.4, .2, .4)
    for m, f in [(76, 'E4'), (81, 'A4')]: held('flute', m, f'LDFlute_susvib_{f}_v1_1', .02, 2.0, .2, .6)
    for m, f in [(43, 'spic_G1_v2_RR1'), (50, 'spic_D2_v2_RR1'), (55, 'Violas_spic_G2_v2_rr1'), (62, 'Violas_spic_D3_v2_rr1'), (69, 'VlnEns_Spic_A3_v2_rr1'), (76, 'VlnEns_Spic_E4_v2_rr1')]: struck('orch', 'spic', m, f, .42, 0, .15)
    for m, f in [(43, 'pizzT_G1_v1_RR1'), (50, 'pizzT_D2_v1_RR1'), (62, 'VlnEns_Pizz_D3_v2_rr1'), (69, 'VlnEns_Pizz_A3_v2_rr1'), (76, 'VlnEns_Pizz_E4_v2_rr1')]: struck('orch', 'pizz', m, f, .6)
    for m, f in [(38, 'D2'), (45, 'A2'), (52, 'E3'), (59, 'B3'), (65, 'F4'), (72, 'C5')]: struck('keys', 'harp', m, f'KSHarp_{f}_mf', 1.7, 0, .6)
    for m, f in [(79, 'G4'), (84, 'C5'), (91, 'G5'), (96, 'C6')]: struck('keys', 'glock', m, f'glock_medium_{f}', 1.2, 0, .5)
    for m, f, s in [(43, 'G1', 2.8), (48, 'C2', 2.6), (57, 'A2', 2.6), (64, 'E3', 2.2), (71, 'B3', 2), (77, 'F4', 1.7), (84, 'C5', 1.5)]: struck('keys', 'piano', m, f'GrandPno_Main_Sus_{f}_v3_rr1', s, 0, .8)
    for n, f, s in [('timpA', 'Timpani2_Hit_v3_rr1_Sum', 1.3), ('timpB', 'Timpani4_Hit_v3_rr1_Sum', 1.2), ('crash', 'cymbal-crash1_ff_rr1', 2.0), ('bigdrum', 'BDrumNewhit_v5_rr1_Sum', .9), ('snrA', 'snare3_f_1', .3), ('snrB', 'snare3_f_2', .3), ('snrC', 'snare3_p_1', .26), ('rim', 'snare3_rimshot_f_1', .28),
                    ('tri', 'Triangle3-Hit_v1_rr1_Sum', 1.0), ('tamb', 'Tamb1-Hit_v2_rr1_Sum', .3), ('shakeA', 'Mid_ShakerDouble_Down_rr1', .2), ('shakeB', 'Mid_ShakerDouble_Up_rr1', .12)]:
        e = note(f); struck('orch', n, 0, f, min(s, len(e) / SR - .02))
    d = note('susCymb1-cresc-Short_v1'); add('orch', 'swell0', fade(cut(d, .2, 2.5), .3, .5))

# ------------------------------------------------------------------ the big worlds
def worlds():
    # the fiddle: bowed notes to hold, short strokes for a reel
    for m, f, l in [(57, 'A3', 1.9), (64, 'E4', 1.5), (69, 'A4', 1.5), (76, 'E5', 1.9), (81, 'A5', 1.5)]: held('fiddle', m, f'LLVln_ArcoVib_{f}_f', .05, l, .2, .45, file='worlds')
    for m, f, t in [(55, 'G2', .02), (60, 'C3', .035), (64, 'E3', .035), (69, 'A3', .035), (72, 'C4', .025), (76, 'E4', .005), (81, 'A4', .015)]: struck('worlds', 'fid', m, f'LLVln_spic_{f}_v2_rr1', .38 - t, t, .1)   # (into the stroke: a slow bow would drag behind the beat)
    for m, f in [(50, '1_Main_D2_vl2_rr1'), (57, '2_Main_A2_vl2_rr1'), (64, '3_Main_E3_vl2_rr1'), (69, '3_Main_A3_vl2_rr1'), (74, '3_Main_D4_vl2_rr1'), (79, '3_Main_G4_vl2_rr2')]: struck('worlds', 'banjo', m, f'Strumstick_Finger_Str{f}', 1.1, 0, .35)
    for m, f in [(60, 'C3'), (64, 'E3'), (72, 'C4'), (79, 'G4')]: held('harm', m, f'Hohner-Special20_Normal_{f}', .1, 1.4, .2, .4, file='worlds')
    for m, f in [(60, 'C4'), (65, 'F4'), (69, 'A4'), (74, 'D5')]: struck('worlds', 'tub', m, f'TB_hit_{f}_v4_1', 2.1, 0, .9)
    for m, f in [(53, 'F2'), (60, 'C3'), (67, 'G3'), (74, 'D4'), (81, 'A4')]: struck('worlds', 'vibe', m, f'Vibes_soft_{f}_v2_rr1_Main', 1.5, 0, .6)
    for n, f, s in [('stomp0', 'Cajon_hit1_f_rr1', .3), ('stomp1', 'Cajon_hit1_f_rr2', .3), ('clap0', 'Clap_rr1', .22), ('clap1', 'Clap_rr2', .22), ('clap2', 'Clap_rr3', .22), ('blockA0', 'wood_click_f_rr1', .18), ('blockB0', 'wood_click3_vl2', .18), ('ratchet0', 'Ratchet2_Crank_v1_rr1_Mid', .28),
                    ('sleigh0', 'Sleighbells_Hit_rr1_Mid', .4), ('sleigh1', 'Sleighbells_Hit_rr2_Mid', .4), ('cow0', 'Cowbell2_Muted_v3_rr1_Mid', .22), ('anvil0', 'Anvil_Hit2_v2_rr1_Mid', .45), ('tree0', 'windchimes_fastAsc1', 2.0)]: struck('worlds', n, 0, f, s, 0, s * .4)
    d = clip(204333)
    for i, a in enumerate((3.84, 5.58, 9.8)): add('worlds', f'goose{i}', fade(hp(cut(d, a, a + .5), 350), .01, .15))
    d = clip(434143); many('worlds', 'cork', hits(hp(d, 60), 3, .3, 4.5, .16, .5, .003))
    add('worlds', 'splash0', fade(hp(cut(clip(398038), .02, .56), 80), .004, .1))
    d = clip(159645); add('worlds', 'creak0', fade(hp(cut(d, 1.3, 2.0), 120), .01, .15)); add('worlds', 'creak1', fade(hp(cut(d, 4.2, 4.5), 120), .01, .08)); add('worlds', 'creak2', fade(hp(cut(d, 4.75, 5.12), 120), .01, .1))

for part in (campus, orchestra, worlds):
    if ONLY in ('', part.__name__): part()

# ------------------------------------------------------------------ level, join, encode
os.makedirs(OUT, exist_ok=True); bank = {}; total = 0; JS = os.path.join(os.path.dirname(OUT), '..', 'src', 'audio', 'bank-data.js')
if ONLY: bank = json.loads(open(JS).read().split('export const BANK = ')[1].rstrip().rstrip(';'))
for file, L in S.items():
    parts, t = [np.zeros(int(HEAD * SR))], HEAD; parts[0][int(.12 * SR):int(.12 * SR) + 3] = [.9, -.9, .5]; info = {}
    for name, d, k in L:
        if file in ('move', 'wet') and 'xf' not in k:   # a step's click is far louder than the step: round it off until the step can be heard
            for _ in range(6):
                short = REF + 1.5 + db(np.abs(d).max()) - loudness(d)
                if short < .5: break
                p = np.abs(d).max(); w = 10 ** (-min(short, 9) / 28) * p; a = np.abs(d); d = np.sign(d) * np.where(a < w * .7, a, w * .7 + w * .3 * np.tanh((a - w * .7) / (w * .3)))
        g = REF - loudness(d); pk = db(np.abs(d).max()); g = min(g, -1.5 - pk); d = d * 10 ** (g / 20)
        info[name] = [round(t, 4), round(len(d) / SR, 4), round(loudness(d), 1)] + ([k.get('xf', 0), round(k.get('ls', 0), 4), k.get('eq', 0), k.get('m', 0)] if 'xf' in k else [0, 0, 0, k['m']] if 'm' in k else [])
        n = int(np.ceil((len(d) + GAP * SR))); parts.append(np.pad(d, (0, n - len(d)))); t += n / SR
    x = np.concatenate(parts + [np.zeros(SR // 10)])
    with tempfile.TemporaryDirectory() as T:
        wavfile.write(f'{T}/a.wav', SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); mp3 = os.path.join(OUT, f'{file}.mp3')
        subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', f'{T}/a.wav', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', {'keys': '64k', 'orch': '64k', 'worlds': '64k'}.get(file, '56k'), '-ac', '1', mp3], check=True)
    size = os.path.getsize(mp3); total += size; bank[file] = dict(bytes=size, sec=round(len(x) / SR, 2), at=.12, s=info); print(f'{file}: {len(L)} slices, {len(x) / SR:.1f} s, {size / 1000:.0f} KB')
print(f'{total / 1000:.0f} KB in all')
with open(JS, 'w') as f:
    f.write('// Written by tools/pack_sound.py: where each recording is in data/snd/*.mp3. [start s, length s, loudness LUFS,\n// crossfade s, loop start s, how alike the two ends of the crossfade are 0..1, midi note]; loops have a crossfade. Do not edit by hand.\n'
            f'export const SND_REF = {REF:g};\nexport const BANK = ' + json.dumps(bank, separators=(',', ':')).replace('},"', '},\n  "') + ';\n')
with open(os.path.join(tempfile.gettempdir(), 'snd-used.json'), 'w') as f: json.dump(sorted(set(n for _, n in used)), f)
