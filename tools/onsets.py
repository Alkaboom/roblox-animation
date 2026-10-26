"""Print speech segments / syllable-ish onsets of a mono 16-bit wav (20 ms RMS frames)."""
import sys, wave, struct, math
w = wave.open(sys.argv[1]); sr = w.getframerate(); n = w.getnframes()
data = struct.unpack('<%dh' % n, w.readframes(n))
hop = sr // 50
rms = [math.sqrt(sum(x * x for x in data[i:i + hop]) / hop) / 32768 for i in range(0, n - hop, hop)]
peak = max(rms)
thr = peak * 0.08
line = ''.join('#' if r > peak * 0.35 else '+' if r > thr else '.' for r in rms)
for i in range(0, len(line), 50):
    print(f'{i / 50:5.1f}s {line[i:i + 50]}')
# onsets: rises from below thr*1.5 to a local peak
ons = []
for i in range(2, len(rms) - 2):
    if rms[i] > thr * 2 and rms[i - 2] < rms[i] * 0.55 and (not ons or i / 50 - ons[-1] > 0.12):
        ons.append(i / 50)
print('onsets', ' '.join(f'{o:.2f}' for o in ons))
