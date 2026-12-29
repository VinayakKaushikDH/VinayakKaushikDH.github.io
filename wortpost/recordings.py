"""Serve only indexed recordings. No user-provided filenames or network destinations."""

import gzip
import json
import urllib.request
import zipfile
from pathlib import Path
from tempfile import NamedTemporaryFile

HERE = Path(__file__).parent
CACHE = HERE / ".cache/audio"
SENTENCES = gzip.decompress((HERE / "sentences.gz").read_bytes())
TATOEBA = {row.split("\t")[0] for row in SENTENCES.decode().splitlines()}
with zipfile.ZipFile(HERE / "thorsten.zip") as archive:
    THORSTEN = json.loads(archive.read("index.json"))
COMMONS = json.loads(gzip.decompress((HERE / "commons.gz").read_bytes()))
PATHS = {"wm-" + str(r[1]): r[-1] for r in COMMONS}
INDEX = json.dumps(
    {"thorsten": THORSTEN, "commons": [row[:-1] for row in COMMONS]}, ensure_ascii=False, separators=(",", ":")
).encode()


def content_type(blob):
    if blob.startswith((b"ID3", b"\xff")):
        return "audio/mpeg"
    if blob.startswith(b"OggS"):
        return "audio/ogg"
    if blob[:4] == b"RIFF" and blob[8:12] == b"WAVE":
        return "audio/wav"
    raise ValueError("Keine gültige Aufnahme.")


def fetch(key):
    if key in THORSTEN:
        with zipfile.ZipFile(HERE / "thorsten.zip") as archive:
            return archive.read(key + ".mp3")
    if key in PATHS:
        url = "https://upload.wikimedia.org" + PATHS[key]
    elif key in TATOEBA:
        echo = HERE.parent / "shadowing/.cache/a1/mp3" / (key + ".mp3")
        if echo.is_file():
            return echo.read_bytes()
        url = "https://audio.tatoeba.org/sentences/deu/" + key + ".mp3"
    else:
        raise ValueError("Keine freigegebene Aufnahme.")
    path = CACHE / key
    if path.is_file():
        return path.read_bytes()
    req = urllib.request.Request(url, headers={"User-Agent": "Wortpost/1.0 (personal German vocabulary study)"})
    with urllib.request.urlopen(req, timeout=18) as res:
        audio = res.read(2000001)
    if len(audio) > 2000000 or len(audio) < 128:
        raise ValueError("Ungültige Dateigröße.")
    content_type(audio)
    CACHE.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=CACHE, delete=False) as tmp:
        tmp.write(audio)
    Path(tmp.name).replace(path)
    return audio


def voice(data):
    audio = fetch(str(data.get("number", "")))
    return audio, content_type(audio)
