import sys,wave,numpy as np
from faster_whisper import WhisperModel
w=wave.open(sys.argv[1]); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
for s in WhisperModel("large-v3-turbo",device="cpu",compute_type="int8").transcribe(x,language="vi")[0]: print(round(s.start,2),round(s.end,2),s.text)
