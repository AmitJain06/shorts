#!/usr/bin/env python3
"""
Generate multi-character, emotion-tagged voiceovers for Doodle Video Studio.

Supports:
  - --engine edge   (default, 100% free, zero API key via Microsoft Edge neural TTS)
  - --engine gemini (optional, requires GEMINI_API_KEY + `pip install google-genai`)

Stitches every dialogue line at its exact `startSec` beat timestamp using FFmpeg,
writes a single timeline-synced MP3 into `public/audio/`, and creates a `.manifest.json`.

Usage:
  python scripts/generate-voices.py scripts/dialogue/container-water-en.json
  python scripts/generate-voices.py scripts/dialogue/container-water-hi.json
  python scripts/generate-voices.py scripts/dialogue/container-water-hi.json --engine gemini
  python scripts/generate-voices.py --list-voices hi-IN
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path
from typing import Any


def load_dotenv_into_environ() -> None:
    """Loads workspace .env values into os.environ if not already non-empty."""
    env_path = Path.cwd() / ".env"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and val and not os.environ.get(key):
            os.environ[key] = val


ELEVENLABS_EMOTION_MAP: dict[str, dict[str, Any]] = {
    "neutral": {
        "v3_tag": "",
        "v3_stability": 0.5,
        "stability": 0.55,
        "similarity_boost": 0.78,
        "style": 0.15,
        "speed": 1.0,
    },
    "happy": {
        "v3_tag": "[cheerfully]",
        "v3_stability": 0.5,
        "stability": 0.42,
        "similarity_boost": 0.78,
        "style": 0.45,
        "speed": 1.04,
    },
    "excited": {
        "v3_tag": "[excited]",
        "v3_stability": 0.0,
        "stability": 0.32,
        "similarity_boost": 0.78,
        "style": 0.72,
        "speed": 1.08,
    },
    "curious": {
        "v3_tag": "[curious]",
        "v3_stability": 0.5,
        "stability": 0.45,
        "similarity_boost": 0.78,
        "style": 0.40,
        "speed": 1.0,
    },
    "surprised": {
        "v3_tag": "[gasps] [surprised]",
        "v3_stability": 0.0,
        "stability": 0.30,
        "similarity_boost": 0.75,
        "style": 0.75,
        "speed": 1.06,
    },
    "confident": {
        "v3_tag": "[confident]",
        "v3_stability": 0.5,
        "stability": 0.58,
        "similarity_boost": 0.82,
        "style": 0.35,
        "speed": 1.02,
    },
    "panicked": {
        "v3_tag": "[panicked] [rushed]",
        "v3_stability": 0.0,
        "stability": 0.28,
        "similarity_boost": 0.75,
        "style": 0.80,
        "speed": 1.14,
    },
    "crying": {
        "v3_tag": "[sad] [sighs]",
        "v3_stability": 0.0,
        "stability": 0.32,
        "similarity_boost": 0.75,
        "style": 0.78,
        "speed": 0.92,
    },
}

# Prosody presets for edge-tts (rate, pitch, volume) mapped to character emotions
EMOTION_PROSODY: dict[str, dict[str, str]] = {
    "neutral": {"rate": "+0%", "pitch": "+0Hz", "volume": "+0%"},
    "happy": {"rate": "+8%", "pitch": "+6Hz", "volume": "+0%"},
    "excited": {"rate": "+14%", "pitch": "+12Hz", "volume": "+6%"},
    "curious": {"rate": "+2%", "pitch": "+5Hz", "volume": "+0%"},
    "surprised": {"rate": "+10%", "pitch": "+14Hz", "volume": "+5%"},
    "confident": {"rate": "+4%", "pitch": "-2Hz", "volume": "+3%"},
    "panicked": {"rate": "+20%", "pitch": "+8Hz", "volume": "+4%"},
    "crying": {"rate": "-10%", "pitch": "-8Hz", "volume": "+0%"},
}

EMOTION_GEMINI_STYLE: dict[str, str] = {
    "neutral": "clear and friendly",
    "happy": "warm, cheerful, and smiling",
    "excited": "highly energetic, thrilled, and upbeat",
    "curious": "inquisitive and intriguing",
    "surprised": "shocked and expressive",
    "confident": "calm, clear, and authoritative teacher",
    "panicked": "fast-paced, nervous, and overwhelmed",
    "crying": "sad, trembling, and defeated",
}


def ffprobe_duration_sec(audio_path: Path) -> float:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(result.stdout.strip() or 0.0)


async def list_edge_voices(locale_filter: str) -> None:
    import edge_tts

    voices = await edge_tts.list_voices()
    filt = locale_filter.lower()
    for v in voices:
        short = v.get("ShortName", "")
        if not filt or filt in short.lower():
            gender = v.get("Gender", "")
            print(f"{short:32s}  {gender}")


async def synth_edge_line(
    text: str,
    voice: str,
    emotion: str,
    output_path: Path,
    retries: int = 4,
) -> None:
    import edge_tts

    prosody = EMOTION_PROSODY.get(emotion, EMOTION_PROSODY["neutral"])
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        try:
            communicate = edge_tts.Communicate(
                text=text,
                voice=voice,
                rate=prosody["rate"],
                pitch=prosody["pitch"],
                volume=prosody["volume"],
            )
            await communicate.save(str(output_path))
            await asyncio.sleep(0.25)
            return
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                wait_sec = 0.9 * attempt
                print(
                    f"    [retry {attempt}/{retries - 1}] edge-tts transient error, retrying in {wait_sec:.1f}s..."
                )
                await asyncio.sleep(wait_sec)
    assert last_err is not None
    raise last_err


def synth_gemini_line(
    text: str,
    voice_name: str,
    language_code: str,
    emotion: str,
    output_path: Path,
    model_name: str,
) -> None:
    from google import genai
    from google.genai import types

    client = genai.Client()
    style = EMOTION_GEMINI_STYLE.get(emotion, emotion)
    prompt = f"Say the following in a {style} tone: {text}"

    response = client.models.generate_content(
        model=model_name,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                language_code=language_code,
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name=voice_name
                    )
                ),
            ),
        ),
    )

    for part in response.candidates[0].content.parts:
        inline = getattr(part, "inline_data", None)
        if inline and inline.mime_type.startswith("audio/"):
            raw_wav = output_path.with_suffix(".wav")
            with wave.open(str(raw_wav), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(24000)
                wf.writeframes(inline.data)
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(raw_wav), "-b:a", "128k", str(output_path)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return

    raise RuntimeError("Gemini TTS response contained no audio payload.")


def synth_elevenlabs_line(
    text: str,
    voice_id: str,
    model_id: str,
    emotion: str,
    output_path: Path,
    previous_text: str | None = None,
    next_text: str | None = None,
    retries: int = 3,
) -> None:
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "ELEVENLABS_API_KEY is missing. Add ELEVENLABS_API_KEY=... to .env."
        )

    preset = ELEVENLABS_EMOTION_MAP.get(emotion, ELEVENLABS_EMOTION_MAP["neutral"])
    is_v3 = model_id == "eleven_v3"
    final_text = text.strip()

    if is_v3:
        if preset["v3_tag"] and not final_text.startswith("["):
            final_text = f"{preset['v3_tag']} {final_text}"
        payload: dict[str, Any] = {
            "text": final_text,
            "model_id": model_id,
            "voice_settings": {
                "stability": preset["v3_stability"],
                "similarity_boost": preset["similarity_boost"],
                "speed": preset["speed"],
            },
        }
    else:
        final_text = re.sub(
            r"\[(excited|cheerfully|curious|gasps|surprised|confident|panicked|rushed|sad|sighs|laughs|whispers|pause)\]\s*",
            "",
            final_text,
            flags=re.IGNORECASE,
        )
        payload = {
            "text": final_text,
            "model_id": model_id,
            "voice_settings": {
                "stability": preset["stability"],
                "similarity_boost": preset["similarity_boost"],
                "style": preset["style"],
                "use_speaker_boost": True,
                "speed": preset["speed"],
            },
        }
        if previous_text:
            payload["previous_text"] = previous_text
        if next_text:
            payload["next_text"] = next_text

    url = (
        f"https://api.elevenlabs.io/v1/text-to-speech/"
        f"{urllib.parse.quote(voice_id)}?output_format=mp3_44100_128"
    )
    body_bytes = json.dumps(payload).encode("utf-8")

    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(
            url,
            data=body_bytes,
            method="POST",
            headers={
                "xi-api-key": api_key,
                "Content-Type": "application/json",
                "Accept": "audio/mpeg",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                audio_bytes = resp.read()
            output_path.write_bytes(audio_bytes)
            time.sleep(0.18)
            return
        except urllib.error.HTTPError as err:
            err_body = err.read().decode("utf-8", errors="replace")
            last_err = RuntimeError(f"ElevenLabs HTTP {err.code}: {err_body[:300]}")
            if err.code in (401, 403, 422):
                raise last_err from err
        except Exception as exc:
            last_err = exc

        if attempt < retries:
            wait_s = 1.2 * attempt
            print(f"    [retry {attempt}/{retries - 1}] ElevenLabs retry in {wait_s:.1f}s...")
            time.sleep(wait_s)

    assert last_err is not None
    raise last_err


def fit_line_to_slot(src: Path, dst: Path, slot_sec: float) -> tuple[float, float]:
    """If a synthesized line runs longer than its beat slot, gently speed it up with atempo."""
    raw_dur = ffprobe_duration_sec(src)
    if slot_sec <= 0.2 or raw_dur <= slot_sec:
        return raw_dur, 1.0

    # Cap speed-up at 1.45x so voices still sound natural
    tempo = min(1.45, raw_dur / max(0.25, slot_sec - 0.08))
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(src),
            "-filter:a",
            f"atempo={tempo:.3f}",
            "-b:a",
            "128k",
            str(dst),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return ffprobe_duration_sec(dst), tempo


def stitch_timeline(
    total_duration_sec: float,
    clips: list[dict[str, Any]],
    output_mp3: Path,
) -> None:
    """Mixes all timestamped dialogue clips onto a silent master track of exact duration."""
    output_mp3.parent.mkdir(parents=True, exist_ok=True)
    args = [
        "ffmpeg",
        "-y",
        "-f",
        "lavfi",
        "-t",
        f"{total_duration_sec:.3f}",
        "-i",
        "anullsrc=r=24000:cl=mono",
    ]
    filter_parts: list[str] = []
    mix_inputs: list[str] = ["[0:a]"]

    for idx, clip in enumerate(clips, start=1):
        args.extend(["-i", str(clip["path"])])
        delay_ms = max(0, int(round(clip["startSec"] * 1000)))
        filter_parts.append(
            f"[{idx}:a]adelay={delay_ms}|{delay_ms},volume=1.0[a{idx}]"
        )
        mix_inputs.append(f"[a{idx}]")

    mix_count = len(mix_inputs)
    filter_parts.append(
        "".join(mix_inputs)
        + f"amix=inputs={mix_count}:duration=first:normalize=0:dropout_transition=0,"
        + "alimiter=limit=0.95[out]"
    )

    args.extend(
        [
            "-filter_complex",
            ";".join(filter_parts),
            "-map",
            "[out]",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "160k",
            "-t",
            f"{total_duration_sec:.3f}",
            str(output_mp3),
        ]
    )
    subprocess.run(args, check=True)


async def generate_from_script(
    script_path: Path,
    engine: str,
    gemini_model: str,
    elevenlabs_voice_override: str | None = None,
    elevenlabs_model: str = "eleven_v3",
) -> None:
    load_dotenv_into_environ()
    data = json.loads(script_path.read_text(encoding="utf-8"))
    workspace_root = Path.cwd()
    total_duration_sec = float(data["totalDurationSec"])
    output_mp3 = workspace_root / data["output"]
    manifest_path = output_mp3.with_suffix(".manifest.json")
    voices_map = data.get("voices", {}).get(engine, {})
    language_code = "hi-IN" if data.get("language") == "hi" else "en-IN"

    if engine == "gemini" and not os.environ.get("GEMINI_API_KEY"):
        raise SystemExit(
            "GEMINI_API_KEY is not set. Set GEMINI_API_KEY in .env or run with --engine edge."
        )
    if engine == "elevenlabs" and not os.environ.get("ELEVENLABS_API_KEY"):
        raise SystemExit(
            "ELEVENLABS_API_KEY is not set. Add ELEVENLABS_API_KEY=... to .env first."
        )

    default_eleven_voice = (
        elevenlabs_voice_override
        or os.environ.get("ELEVENLABS_VOICE_ID", "").strip()
        or "d0grukerEzs069eKIauC"
    )
    resolved_eleven_model = (
        elevenlabs_model
        or os.environ.get("ELEVENLABS_MODEL_ID", "").strip()
        or "eleven_v3"
    )

    print(
        f"[voices] Generating {len(data['lines'])} lines for '{data['id']}' using engine={engine}..."
    )

    clips: list[dict[str, Any]] = []
    manifest_lines: list[dict[str, Any]] = []
    all_lines: list[dict[str, Any]] = data["lines"]

    with tempfile.TemporaryDirectory(prefix="doodle_tts_") as tmpdir:
        tmp = Path(tmpdir)
        for i, line in enumerate(all_lines, start=1):
            beat_id = line["beatId"]
            speaker = line.get("speaker", "L")
            emotion = line.get("emotion", "neutral")
            text = line["text"]
            start_sec = float(line["startSec"])
            end_sec = float(line["endSec"])
            slot_sec = max(0.3, end_sec - start_sec)

            if engine == "elevenlabs":
                voice = (
                    elevenlabs_voice_override
                    or voices_map.get(speaker)
                    or voices_map.get("narrator")
                    or default_eleven_voice
                )
            else:
                voice = voices_map.get(speaker) or voices_map.get("narrator")
                if not voice:
                    raise SystemExit(
                        f"No voice mapped for speaker '{speaker}' in engine '{engine}'."
                    )

            raw_clip = tmp / f"{i:02d}_{beat_id}_raw.mp3"
            fit_clip = tmp / f"{i:02d}_{beat_id}_fit.mp3"

            if engine == "edge":
                await synth_edge_line(text, voice, emotion, raw_clip)
            elif engine == "elevenlabs":
                prev_txt = all_lines[i - 2]["text"] if i > 1 else None
                next_txt = all_lines[i]["text"] if i < len(all_lines) else None
                synth_elevenlabs_line(
                    text=text,
                    voice_id=voice,
                    model_id=resolved_eleven_model,
                    emotion=emotion,
                    output_path=raw_clip,
                    previous_text=prev_txt,
                    next_text=next_txt,
                )
            else:
                synth_gemini_line(
                    text, voice, language_code, emotion, raw_clip, gemini_model
                )

            final_dur, tempo = fit_line_to_slot(raw_clip, fit_clip, slot_sec)
            chosen_path = fit_clip if tempo > 1.001 else raw_clip

            clips.append({"path": chosen_path, "startSec": start_sec})
            manifest_lines.append(
                {
                    "beatId": beat_id,
                    "speaker": speaker,
                    "voice": voice,
                    "emotion": emotion,
                    "startSec": start_sec,
                    "endSec": end_sec,
                    "durationSec": round(final_dur, 3),
                    "tempoApplied": round(tempo, 3),
                    "text": text,
                }
            )
            print(
                f"  [{i:02d}/{len(data['lines']):02d}] {beat_id:22s} "
                f"{speaker}({emotion:9s}) dur={final_dur:.2f}s / slot={slot_sec:.2f}s "
                f"(tempo={tempo:.2f}x)"
            )

        stitch_timeline(total_duration_sec, clips, output_mp3)

    manifest = {
        "id": data["id"],
        "language": data.get("language", "en"),
        "engine": engine,
        "totalDurationSec": total_duration_sec,
        "audioFile": data["output"],
        "lines": manifest_lines,
    }
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"[voices] Saved audio:    {output_mp3}")
    print(f"[voices] Saved manifest: {manifest_path}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate multi-character Hindi/English voiceovers for Doodle Video Studio."
    )
    parser.add_argument(
        "script",
        nargs="?",
        help="Path to dialogue JSON file (e.g. scripts/dialogue/container-water-en.json)",
    )
    parser.add_argument(
        "--engine",
        choices=["edge", "elevenlabs", "gemini"],
        default="edge",
        help="TTS engine (default: edge)",
    )
    parser.add_argument(
        "--elevenlabs-voice",
        default=None,
        help="ElevenLabs voice_id override (defaults to ELEVENLABS_VOICE_ID in .env)",
    )
    parser.add_argument(
        "--elevenlabs-model",
        default=None,
        help="ElevenLabs model_id (default: eleven_v3 or ELEVENLABS_MODEL_ID in .env)",
    )
    parser.add_argument(
        "--gemini-model",
        default="gemini-2.5-flash-preview-tts",
        help="Gemini TTS model name when --engine gemini is used",
    )
    parser.add_argument(
        "--list-voices",
        metavar="FILTER",
        help="List available edge-tts voices matching FILTER (e.g. hi-IN or en-IN)",
    )
    args = parser.parse_args()

    if args.list_voices is not None:
        asyncio.run(list_edge_voices(args.list_voices))
        return

    if not args.script:
        parser.error("Provide a dialogue JSON path, or use --list-voices.")

    script_path = Path(args.script)
    if not script_path.exists():
        raise SystemExit(f"Dialogue script not found: {script_path}")

    asyncio.run(
        generate_from_script(
            script_path,
            args.engine,
            args.gemini_model,
            args.elevenlabs_voice,
            args.elevenlabs_model or "eleven_v3",
        )
    )


if __name__ == "__main__":
    main()
