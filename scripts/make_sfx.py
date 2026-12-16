"""Generate the game's sound effects and music loop as WAV, then MP3 via ffmpeg."""
import numpy as np, wave, subprocess, os, sys

SR = 22050
OUT = sys.argv[1] if len(sys.argv) > 1 else "assets/sfx"
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def t(d): return np.arange(int(SR * d)) / SR
def env(n, a=0.005, r=0.1):
    e = np.ones(n); ai = max(1, int(a * SR)); ri = max(1, int(r * SR))
    e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri); return e
def sq(f, d, duty=.5): x = t(d); return np.where((x * f) % 1 < duty, 1.0, -1.0)
def tri(f, d): x = t(d); return 2 * np.abs(2 * ((x * f) % 1) - 1) - 1
def sweep(f0, f1, d, kind="sq"):
    x = t(d); f = np.linspace(f0, f1, len(x)); ph = np.cumsum(f) / SR
    return np.where(ph % 1 < .5, 1., -1.) if kind == "sq" else np.sin(2 * np.pi * ph)
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def hp(x, a=.9):
    y = np.zeros_like(x); p = 0; px = 0
    for i, v in enumerate(x): p = a * (p + v - px); px = v; y[i] = p
    return y
def cat(*xs): return np.concatenate(xs)
def save(name, x, vol=.8):
    x = x / (np.max(np.abs(x)) + 1e-9) * vol
    p = f"{OUT}/{name}.wav"
    with wave.open(p, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", p, "-codec:a", "libmp3lame", "-b:a", "64k", f"{OUT}/{name}.mp3"], check=True)
    os.remove(p)

# snap: sharp high-passed crack with a woody click
n = noise(.09); n = hp(n, .82) * np.exp(-t(.09) * 55)
click = np.sin(2 * np.pi * 1900 * t(.09)) * np.exp(-t(.09) * 120)
save("snap", n * .9 + click * .5, .85)

save("good", cat(sq(660, .05, .25) * env(1102, .002, .02), sq(990, .07, .25) * env(1543, .002, .05)), .45)
save("bad", sweep(220, 90, .28) * env(int(SR * .28), .003, .12), .5)
pin = cat(*[tri(f, .07) * env(1543, .002, .04) for f in (880, 1108, 1318, 1760)])
save("pin", pin, .55)
fan = cat(*[sq(f, d, .25) * env(int(SR * d), .003, .04) for f, d in ((523, .1), (659, .1), (784, .1), (1046, .32))])
save("promo", fan, .5)
alarm = cat(*[sweep(400, 900, .16) * env(int(SR * .16), .003, .03) for _ in range(3)])
save("raid", alarm, .45)
save("tick", tri(1400, .03) * env(661, .001, .02), .35)
fired = cat(*[tri(f, d) * env(int(SR * d), .005, .06) for f, d in ((392, .22), (370, .22), (349, .22), (330, .55))])
save("fired", fired, .5)
save("tap", sq(1200, .025, .3) * env(551, .001, .015), .3)
save("slow", sweep(900, 200, .5, "sin") * env(int(SR * .5), .005, .2), .5)

# music: 16 bars at 128 bpm, bass + arp + drums, loops cleanly
bpm = 128; beat = 60 / bpm; step = beat / 2
L = int(SR * step * 8 * 16)
mix = np.zeros(L)
prog = [(110, 220), (87.3, 175), (130.8, 262), (98, 196)]  # A, F, C, G
arp_notes = {110: [440, 523, 659, 523], 87.3: [349, 440, 523, 440], 130.8: [523, 659, 784, 659], 98: [392, 494, 587, 494]}
for bar in range(16):
    root, _ = prog[bar % 4]
    for s in range(8):
        i = int((bar * 8 + s) * step * SR)
        d = step * .9
        b = sq(root * (2 if s % 2 else 1), d, .5) * env(int(SR * d), .003, .05) * .32
        mix[i:i + len(b)] += b[:L - i]
        if bar >= 4:
            f = arp_notes[root][s % 4] * (2 if bar >= 12 else 1)
            a = sq(f, step * .6, .25) * env(int(SR * step * .6), .002, .04) * .16
            mix[i:i + len(a)] += a[:L - i]
        if s % 2 == 0:
            k = np.sin(2 * np.pi * np.cumsum(np.linspace(150, 45, int(SR * .12))) / SR) * np.exp(-t(.12) * 30) * .6
            if s % 4 == 2:
                k = hp(noise(.1), .7) * np.exp(-t(.1) * 35) * .35
            mix[i:i + len(k)] += k[:L - i]
        h = hp(noise(.03), .5) * np.exp(-t(.03) * 120) * .12
        mix[i:i + len(h)] += h[:L - i]
save("music", mix, .55)
print("ok")
