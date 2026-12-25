"""One private job. Read 16 kHz mono PCM from stdin and emit word timings."""
import json
import sys
from pathlib import Path

from vosk import KaldiRecognizer, Model, SetLogLevel

SetLogLevel(-1)
model = Model(str(Path(__file__).parent / ".cache" / "vosk-model-small-de-0.15"))
recognizer = KaldiRecognizer(model, 16000)
recognizer.SetWords(True)
recognizer.AcceptWaveform(sys.stdin.buffer.read())
print(json.dumps(json.loads(recognizer.FinalResult()).get("result", [])))
