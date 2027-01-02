#!/usr/bin/env python3
"""
Synthesize a single TTS preview clip to stdout (raw MP3 bytes) or --output path.
Used by scripts/recorder-server.mjs for the interactive /voice-lab page.
"""

from __future__ import annotations

import argparse
import asyncio
import sys

EMOTION_PROSODY = {
    "neutral": {"rate": "+0%", "pitch": "+0Hz", "volume": "+0%"},
    "happy": {"rate": "+8%", "pitch": "+6Hz", "volume": "+0%"},
    "excited": {"rate": "+14%", "pitch": "+12Hz", "volume": "+6%"},
    "curious": {"rate": "+2%", "pitch": "+5Hz", "volume": "+0%"},
    "surprised": {"rate": "+10%", "pitch": "+14Hz", "volume": "+5%"},
    "confident": {"rate": "+4%", "pitch": "-2Hz", "volume": "+3%"},
    "panicked": {"rate": "+20%", "pitch": "+8Hz", "volume": "+4%"},
    "crying": {"rate": "-10%", "pitch": "-8Hz", "volume": "+0%"},
}


async def run(
    text: str,
    voice: str,
    emotion: str,
    rate: str | None,
    pitch: str | None,
    output: str,
) -> None:
    import edge_tts

    preset = EMOTION_PROSODY.get(emotion, EMOTION_PROSODY["neutral"])
    communicate = edge_tts.Communicate(
        text=text,
        voice=voice,
        rate=rate or preset["rate"],
        pitch=pitch or preset["pitch"],
        volume=preset["volume"],
    )
    await communicate.save(output)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--text", required=True)
    parser.add_argument("--voice", default="hi-IN-MadhurNeural")
    parser.add_argument("--emotion", default="neutral")
    parser.add_argument("--rate")
    parser.add_argument("--pitch")
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    try:
        asyncio.run(
            run(args.text, args.voice, args.emotion, args.rate, args.pitch, args.output)
        )
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
