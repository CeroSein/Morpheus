"""Regenerate Morpheus demo audio and icons. Requires Python 3 and FFmpeg with libmp3lame.
Generated media and this generator are dedicated under CC0-1.0.
"""
from array import array
import math
from pathlib import Path
import struct
import subprocess
import sys
import zlib

PUBLIC = Path(__file__).resolve().parent / "public"
RATE = 22050
# Keep enough audio for all clip offsets in AudioMass's example arrangement.
STEMS = [
    ("guitar-lead", 29, 4), ("guitar-rhythm", 29, 0), ("drums", 78, -1),
    ("bass", 78, -12), ("piano", 50, 0), ("harp-2", 51, 12),
    ("picolo-1", 50, 19), ("flute-1", 50, 7), ("flute-2", 50, 12),
    ("choirs", 25, -5),
]

def write_audio(path, duration, transpose, voice):
    # Synthesize a repeating two-bar phrase directly from oscillators.
    notes = [0, 7, 3, 10, 5, 12, 7, 3, 0, 5, 10, 7, 3, 7, 12, 5]
    phrase = array("h")
    for i in range(4 * RATE):
        step, within = divmod(i * 4, RATE)
        t = within / (RATE * 4)
        pitch = 220 * 2 ** ((transpose + notes[step]) / 12)
        phase = math.tau * pitch * t
        envelope = min(t * 120, 1) * math.exp(-t * (8 + voice % 7)) * min((.25-t)*70,1)
        if voice == -1:
            signal = math.sin(math.tau * (52*t + 1.9*(1-math.exp(-t*35)))) * math.exp(-t*21)
        else:
            signal = math.sin(phase) + .25 * math.sin((2 + voice % 4)*phase)
        phrase.append(round(6800 * envelope * signal))
    if sys.byteorder != "little":
        phrase.byteswap()
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = (phrase.tobytes() * math.ceil(duration/4))[:duration*RATE*2]
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                    "-c:a", "libmp3lame", "-b:a", "64k", "-metadata", "artist=Morpheus",
                    "-metadata", "comment=Original synthesized demo, CC0-1.0", str(path)],
                   input=pcm, check=True)

def write_icon(path, size):
    # A solid waveform on a dark square, drawn directly at each target size.
    heights = [.17, .32, .54, .76, .44, .62, .27]
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            slot = ((x+.5)/size-.15)*10
            bar = 0 <= slot < len(heights) and slot%1 < .68
            lit = bar and abs((y+.5)/size-.5) < heights[int(slot)]/2
            rows.extend((235, 239, 230) if lit else (26, 31, 33))
    def chunk(kind, data):
        return struct.pack(">I", len(data))+kind+data+struct.pack(">I", zlib.crc32(kind+data))
    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR", header)+chunk(b"IDAT", zlib.compress(rows))+chunk(b"IEND", b""))

if __name__ == "__main__":
    for index, (name, duration, pitch) in enumerate(STEMS):
        write_audio(PUBLIC/"mp3"/"multi"/(name+".mp3"), duration, pitch, -1 if name=="drums" else index)
    write_audio(PUBLIC/"test.mp3", 24, 0, 2)
    write_audio(PUBLIC/"piano-sample.mp3", 24, 7, 0)
    write_icon(PUBLIC/"ico.png", 32)
    write_icon(PUBLIC/"icon.png", 144)
