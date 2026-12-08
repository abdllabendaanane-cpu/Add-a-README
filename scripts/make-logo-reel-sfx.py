"""Sound for the "name to logo" reel (src/logos/LogoReel.tsx): a light
120 BPM bed (soft kick, snaps, shaker, bass and electric-piano chords) plus
mouse clicks, whooshes and pops at the times in src/logos/cues.json, and a
chime when the real logo appears.

Run with: python3 scripts/make-logo-reel-sfx.py
"""

import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CUES = json.loads((ROOT / 'src/logos/cues.json').read_text())
OUT = ROOT / 'public/audio/logo-reel.wav'
SR = 48000
SCENE = CUES['sceneSec']
TOTAL = 5 * SCENE + CUES['endSec']
BEAT = 0.5
rng = np.random.default_rng(7)

n = int(TOTAL * SR)
mix = np.zeros((n, 2))


def tt(sec):
    return np.arange(int(sec * SR)) / SR


def band(x, lo, hi):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(spec, len(x))


def norm(x):
    m = np.max(np.abs(x))
    return x / m if m else x


def add(sig, at, gain, pan=0.0):
    i = int(at * SR)
    if at < 0 or i >= n:
        return
    sig = sig[: n - i]
    mix[i : i + len(sig), 0] += sig * gain * (1 - max(0.0, pan))
    mix[i : i + len(sig), 1] += sig * gain * (1 + min(0.0, pan))


def kick():
    t = tt(0.35)
    f = 48 + 90 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.14)


def snap():
    t = tt(0.15)
    return norm(band(rng.standard_normal(len(t)), 1800, 7000)) * np.exp(-t / 0.025)


def shaker():
    t = tt(0.08)
    return norm(band(rng.standard_normal(len(t)), 6000, 14000)) * np.sin(np.pi * t / 0.08) ** 2


def ep(freqs, dur):
    t = tt(dur)
    x = sum(np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) for f in freqs)
    env = np.minimum(1, t / 0.01) * np.exp(-t / 1.1)
    return norm(x) * env * (0.85 + 0.15 * np.sin(2 * np.pi * 5 * t))


def bass(f, dur):
    t = tt(dur)
    return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t / 0.6)


def click():
    t = tt(0.04)
    return norm(band(rng.standard_normal(len(t)), 2000, 9000) * np.exp(-t / 0.004) + 0.4 * np.sin(2 * np.pi * 2600 * t) * np.exp(-t / 0.006))


def whoosh(dur=0.45):
    t = tt(dur)
    return norm(band(rng.standard_normal(len(t)), 400, 5000)) * np.sin(np.pi * t / dur) ** 3


def pop():
    t = tt(0.18)
    f = 500 + 900 * (1 - np.exp(-t / 0.03))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)


def chime(base=880.0, dur=2.2):
    t = tt(dur)
    x = sum(np.sin(2 * np.pi * base * k * t) * np.exp(-t / (0.9 / k)) / k for k in (1, 2.01, 3.03, 4.2))
    return norm(x) * np.minimum(1, t / 0.005)


# chords per 2-second bar: Am7, Fmaj7, C, G
CHORDS = [
    ([220.0, 261.63, 329.63, 392.0], 55.0),
    ([174.61, 220.0, 261.63, 329.63], 43.65),
    ([196.0, 261.63, 329.63, 392.0], 65.41),
    ([196.0, 246.94, 293.66, 392.0], 49.0),
]

for b in range(int((5 * SCENE) / BEAT)):
    at = b * BEAT
    in_bar = b % 4
    if in_bar in (0, 2):
        add(kick(), at, 0.55)
    if in_bar in (1, 3):
        add(snap(), at, 0.32, 0.15)
    for s in (0, 0.25):
        add(shaker(), at + s, 0.1, -0.25)
    if in_bar == 0:
        chord, root = CHORDS[(b // 4) % 4]
        add(ep(chord, 2.0), at, 0.22, 0.1)
        add(bass(root * 2, 1.0), at, 0.35)
        add(bass(root * 2, 0.9), at + 1.0, 0.28)

# interface sounds from the cues
for i in range(5):
    base = i * SCENE
    for c in CUES['clicks'][i]:
        add(click(), base + c, 0.55)
    for w in CUES['whooshes'][i]:
        add(whoosh(), base + w - 0.1, 0.22, 0.3 if i % 2 else -0.3)
    for p in CUES['pops'][i]:
        add(pop(), base + p, 0.3)

# the real logo appears, then the end card
add(chime(880.0), 4 * SCENE + 3.0, 0.32)
add(chime(1318.5), 4 * SCENE + 3.05, 0.18)
end = 5 * SCENE
add(chime(659.25, 3.0), end + 0.1, 0.3)
t = tt(CUES['endSec'])
add(ep(CHORDS[0][0], CUES['endSec']) * np.exp(-t / 2.5), end, 0.25)

fade_in = np.minimum(1, np.arange(n) / (0.2 * SR))
fade_out = np.clip((TOTAL - np.arange(n) / SR) / 1.2, 0, 1)
mix *= (fade_in * fade_out)[:, None]
mix *= 10 ** (-1.5 / 20) / np.max(np.abs(mix))

OUT.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(OUT), 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print(f'{OUT.relative_to(ROOT)}: {TOTAL}s')
