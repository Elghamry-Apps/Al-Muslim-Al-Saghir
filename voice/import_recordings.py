"""Import the parent's recordings: python3 voice/import_recordings.py <zip> [...]
Cleans each take (low-cut, light denoise, trims silence, evens loudness) and writes audio/<key>.mp3."""
import sys, os, json, zipfile, subprocess, tempfile
APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = ("highpass=f=70,afftdn=nr=10:nf=-45,"
     "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,"
     "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,"
     "loudnorm=I=-17:TP=-1.5:LRA=9,adelay=120|120,apad=pad_dur=0.25")
n = 0
for z in sys.argv[1:]:
    with zipfile.ZipFile(z) as zf, tempfile.TemporaryDirectory() as td:
        man = json.loads(zf.read('manifest.json'))
        for m in man:
            src = os.path.join(td, m['file']); open(src, 'wb').write(zf.read(m['file']))
            out = os.path.join(APP, 'audio', m['k'] + '.mp3')
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', F, '-ac', '1', '-ar', '44100', '-b:a', '64k', out], check=True)
            n += 1
print('imported', n)
# keep the offline-download list in step with the audio folder
keys = sorted(f[:-4] for f in os.listdir(os.path.join(APP, 'audio')) if f.endswith('.mp3'))
json.dump(keys, open(os.path.join(APP, 'audio', 'index.json'), 'w'))
