"""Placeholder beat for the page promo (src/promo/PagePromo.tsx): 120 BPM,
16.5 s, with hits on the scene cuts (1, 3, 5, 6.5, 9.5 and 14 s).
Replace public/audio/promo-beat.wav with the chosen song when there is one.

Run with: python3 scripts/make-promo-beat.py
"""

import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/audio/promo-beat.wav'
SR = 48000
TOTAL = 16.5
BEAT = 0.5  # 120 BPM
rng = np.random.default_rng(2026)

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
    if i >= n or at < 0:
        return
    sig = sig[: n - i]
    mix[i : i + len(sig), 0] += sig * gain * (1 - max(0.0, pan))
    mix[i : i + len(sig), 1] += sig * gain * (1 + min(0.0, pan))


def kick():
    t = tt(0.45)
    f = 45 + 110 * np.exp(-t / 0.035)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18)


def clap():
    t = tt(0.25)
    noise = band(rng.standard_normal(len(t)), 900, 5000)
    env = np.zeros(len(t))
    for d in (0, 0.011, 0.022):
        env += np.where(t >= d, np.exp(-(t - d) / 0.012), 0)
    env += 0.5 * np.exp(-t / 0.09)
    return norm(noise * env)


def hat(open_=False):
    t = tt(0.25 if open_ else 0.06)
    return norm(band(rng.standard_normal(len(t)), 7000, 16000)) * np.exp(-t / (0.08 if open_ else 0.018))


def bass(freq, dur):
    t = tt(dur)
    f = freq * (1 + 0.6 * np.exp(-t / 0.04))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.7))
    return np.tanh(2.2 * x) / np.tanh(2.2)


def pluck(freq, dur=0.4):
    t = tt(dur)
    x = sum(np.sin(2 * np.pi * freq * h * t) / h for h in range(1, 7))
    return norm(x) * np.exp(-t / 0.12)


def riser(dur):
    t = tt(dur)
    return norm(band(rng.standard_normal(len(t)), 500, 9000)) * (t / dur) ** 2.4


def impact(dur=2.5):
    t = tt(dur)
    f = 30 + 90 * np.exp(-t / 0.12)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.9)
    tail = band(rng.standard_normal(len(t)), 80, 6000) * np.exp(-t / 0.7)
    return norm(sub + 0.35 * norm(tail))


def whoosh(dur=0.4):
    t = tt(dur)
    env = np.sin(np.pi * t / dur) ** 2
    return norm(band(rng.standard_normal(len(t)), 300, 3500)) * env


A1, C2, F1, G1 = 55.0, 65.41, 43.65, 49.0
ARP = [440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 440.0, 392.0]
bars_bass = [A1, A1, F1, G1]

# intro: low pad and ticking hats, phone whooshes
t = tt(1.0)
add(norm(np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 164.8 * t)) * (t / 1.0), 0, 0.12)
for k in range(8):
    add(hat(), k * 0.125, 0.06)
add(whoosh(), 0.35, 0.25, -0.3)
add(riser(1.0), 0.0, 0.18)

for b in range(int(TOTAL / BEAT)):
    at = b * BEAT
    if at < 1.0 or at >= 14.0:
        continue
    beat_in_bar = b % 4
    white = 6.5 <= at < 9.5
    drop = at >= 9.5
    # kicks: 1 and 3, plus a pickup on the "and" of 4
    if not white and beat_in_bar in (0, 2):
        add(kick(), at, 0.95 if drop else 0.85)
    if not white and beat_in_bar == 3 and (b // 4) % 2:
        add(kick(), at + 0.25, 0.6)
    if white and beat_in_bar == 0:
        add(kick(), at, 0.6)
    # clap on 2 and 4
    if beat_in_bar in (1, 3):
        add(clap(), at, 0.5 if not white else 0.42, 0.1)
    # hats: 8ths, 16th rolls in the drop
    for s in (0, 0.25):
        add(hat(), at + s, 0.16 if not white else 0.2, -0.2)
    if drop and beat_in_bar == 3:
        for s in (0.125, 0.375):
            add(hat(), at + s, 0.11, 0.2)
    if beat_in_bar == 2 and not drop:
        add(hat(True), at + 0.25, 0.1, 0.3)
    # 808 on bar starts
    if not white and beat_in_bar == 0:
        bar = (b // 4) % 4
        add(bass(bars_bass[bar], 1.6), at, 0.55 if drop else 0.42)
    # plucked arpeggio
    if white or (1.0 <= at < 6.5):
        for s, freq in zip((0, 0.25), ARP[(2 * b) % 8 : (2 * b) % 8 + 2]):
            add(pluck(freq), at + s, 0.08 if not white else 0.12, 0.25)

# transitions
add(whoosh(0.5), 2.6, 0.3, 0.3)  # dive into the screen
add(riser(1.0), 2.0, 0.18)
add(impact(1.2), 3.0, 0.35)  # hologram
add(impact(1.0), 5.0, 0.3)  # cube
add(whoosh(0.35), 6.2, 0.3)
add(impact(1.0), 6.5, 0.35)  # white words
add(riser(1.5), 8.0, 0.22)
add(impact(1.6), 9.5, 0.55)  # dark words, drop
for k in range(8):  # snare roll into the end card
    add(clap(), 13.5 + k * 0.0625, 0.18 + k * 0.03)
add(impact(2.5), 14.0, 0.8)  # end card

fade = np.clip((TOTAL - np.arange(n) / SR) / 1.5, 0, 1)
mix *= fade[:, None]
mix *= 10 ** (-1.5 / 20) / np.max(np.abs(mix))

OUT.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(OUT), 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print(f'{OUT.relative_to(ROOT)}: {TOTAL}s')
