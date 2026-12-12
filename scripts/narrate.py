from pathlib import Path
import hashlib
import re
import subprocess
import tempfile
import numpy as np
import soundfile as sf
from kokoro import KPipeline

source = Path("letter.txt")
original = source.read_bytes()
text = original.decode("utf-8")
# Remove presentation-only Markdown markers from the spoken copy, never the source.
spoken = re.sub(r"(?m)^#{1,6} ", "", text).replace("**", "")
pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
with tempfile.TemporaryDirectory() as tmp:
    wav = Path(tmp) / "letter.wav"
    with sf.SoundFile(wav, mode="w", samplerate=24000, channels=1, subtype="PCM_16") as out:
        for paragraph in spoken.splitlines():
            if not paragraph.strip():
                continue
            for _, _, audio in pipeline(paragraph, voice="am_michael", speed=0.95):
                out.write(audio)
            out.write(np.zeros(4800, dtype=np.float32))
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-i", str(wav), "-codec:a", "libmp3lame", "-b:a", "48k", "narration.mp3"], check=True)
assert source.read_bytes() == original, "Letter changed"
assert 0 < Path("narration.mp3").stat().st_size < 25 * 1024 * 1024
Path("narration.sha256").write_text(hashlib.sha256(original).hexdigest() + "\n")
