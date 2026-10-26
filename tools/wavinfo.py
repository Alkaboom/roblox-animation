import sys, wave
w = wave.open(sys.argv[1])
print(w.getframerate(), w.getnchannels(), w.getsampwidth(), round(w.getnframes() / w.getframerate(), 3))
