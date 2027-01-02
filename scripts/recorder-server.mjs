import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = Number(process.env.RECORDER_PORT || 4300);
const RECORDINGS_DIR = path.resolve(process.cwd(), 'recordings');
const TTS_PREVIEW_SCRIPT = path.resolve(process.cwd(), 'scripts', 'tts-preview.py');
const ENV_FILE_PATH = path.resolve(process.cwd(), '.env');
const ALLOWED_FPS = new Set([30, 45, 60]);

/**
 * Reads .env fresh on demand so pasting ELEVENLABS_API_KEY into .env works immediately
 * without restarting `npm run recorder`.
 */
function loadDotEnvMap() {
  const map = {};
  if (!fs.existsSync(ENV_FILE_PATH)) return map;
  const raw = fs.readFileSync(ENV_FILE_PATH, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    map[key] = val;
  }
  return map;
}

function getEnvVar(key, fallback = '') {
  const fileMap = loadDotEnvMap();
  return (fileMap[key] || process.env[key] || fallback).trim();
}

function upsertDotEnvVars(updates) {
  let lines = fs.existsSync(ENV_FILE_PATH)
    ? fs.readFileSync(ENV_FILE_PATH, 'utf-8').split(/\r?\n/)
    : ['# Local environment variables (gitignored)'];
  const remaining = { ...updates };

  lines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return line;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) return line;
    const key = trimmed.slice(0, eq).trim();
    if (Object.prototype.hasOwnProperty.call(remaining, key)) {
      const nextVal = remaining[key];
      delete remaining[key];
      return `${key}=${nextVal}`;
    }
    return line;
  });

  for (const [key, val] of Object.entries(remaining)) {
    if (val !== undefined) {
      lines.push(`${key}=${val}`);
    }
  }
  fs.writeFileSync(ENV_FILE_PATH, lines.join('\n').replace(/\n+$/, '\n'), 'utf-8');
}

const ELEVENLABS_MODELS = [
  {
    id: 'eleven_v3',
    label: 'Eleven v3 (Best Emotions + [audio tags])',
    supportsAudioTags: true,
  },
  {
    id: 'eleven_multilingual_v2',
    label: 'Multilingual v2 (Smooth Hindi/Hinglish Context)',
    supportsAudioTags: false,
  },
  {
    id: 'eleven_flash_v2_5',
    label: 'Flash v2.5 (Fast • 50% Lower Credit Cost)',
    supportsAudioTags: false,
  },
];

/**
 * Emotion -> ElevenLabs mapping:
 * - For `eleven_v3`: uses inline performance `[audio tags]` + discrete stability (0.0 Creative, 0.5 Natural, 1.0 Robust).
 * - For `eleven_multilingual_v2` / `eleven_flash_v2_5`: uses continuous stability, style exaggeration, and speed.
 */
const ELEVENLABS_EMOTION_MAP = {
  neutral: {
    v3Tag: '',
    v3Stability: 0.5,
    stability: 0.55,
    similarity_boost: 0.78,
    style: 0.15,
    speed: 1.0,
  },
  happy: {
    v3Tag: '[cheerfully]',
    v3Stability: 0.5,
    stability: 0.42,
    similarity_boost: 0.78,
    style: 0.45,
    speed: 1.04,
  },
  excited: {
    v3Tag: '[excited]',
    v3Stability: 0.0,
    stability: 0.32,
    similarity_boost: 0.78,
    style: 0.72,
    speed: 1.08,
  },
  curious: {
    v3Tag: '[curious]',
    v3Stability: 0.5,
    stability: 0.45,
    similarity_boost: 0.78,
    style: 0.4,
    speed: 1.0,
  },
  surprised: {
    v3Tag: '[gasps] [surprised]',
    v3Stability: 0.0,
    stability: 0.3,
    similarity_boost: 0.75,
    style: 0.75,
    speed: 1.06,
  },
  confident: {
    v3Tag: '[confident]',
    v3Stability: 0.5,
    stability: 0.58,
    similarity_boost: 0.82,
    style: 0.35,
    speed: 1.02,
  },
  panicked: {
    v3Tag: '[panicked] [rushed]',
    v3Stability: 0.0,
    stability: 0.28,
    similarity_boost: 0.75,
    style: 0.8,
    speed: 1.14,
  },
  crying: {
    v3Tag: '[sad] [sighs]',
    v3Stability: 0.0,
    stability: 0.32,
    similarity_boost: 0.75,
    style: 0.78,
    speed: 0.92,
  },
};

async function fetchElevenLabsVoices(overrideApiKey) {
  const apiKey = (overrideApiKey || getEnvVar('ELEVENLABS_API_KEY')).trim();
  if (!apiKey) {
    throw new Error(
      'ELEVENLABS_API_KEY is missing. Add it to .env or paste it in the ElevenLabs settings bar.',
    );
  }
  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    method: 'GET',
    headers: { 'xi-api-key': apiKey },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      data?.detail?.message || data?.detail || `ElevenLabs returned HTTP ${res.status}`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  const list = Array.isArray(data?.voices) ? data.voices : [];
  return list.map((v) => ({
    voice_id: v.voice_id,
    name: v.name,
    category: v.category || 'premade',
    labels: v.labels || {},
    preview_url: v.preview_url || null,
  }));
}

async function synthesizeElevenLabsMp3({
  text,
  voiceId,
  modelId,
  emotion,
  autoTag = true,
  previousText,
  nextText,
  overrideApiKey,
}) {
  const apiKey = (overrideApiKey || getEnvVar('ELEVENLABS_API_KEY')).trim();
  if (!apiKey) {
    throw new Error(
      'ELEVENLABS_API_KEY is missing. Add it to .env or paste it in the ElevenLabs settings bar.',
    );
  }
  const resolvedVoice = (
    voiceId ||
    getEnvVar('ELEVENLABS_VOICE_ID', 'd0grukerEzs069eKIauC')
  ).trim();
  const resolvedModel = (
    modelId ||
    getEnvVar('ELEVENLABS_MODEL_ID', 'eleven_v3')
  ).trim();
  const preset =
    ELEVENLABS_EMOTION_MAP[emotion] || ELEVENLABS_EMOTION_MAP.neutral;

  const isV3 = resolvedModel === 'eleven_v3';
  let finalText = text.trim();

  if (isV3) {
    // Inject performance audio tag unless user already wrote custom [tags]
    if (autoTag && preset.v3Tag && !finalText.startsWith('[')) {
      finalText = `${preset.v3Tag} ${finalText}`;
    }
  } else {
    // Strip inline [audio tags] on v2 / flash models so brackets aren't spoken aloud
    finalText = finalText.replace(
      /\[(excited|cheerfully|curious|gasps|surprised|confident|panicked|rushed|sad|sighs|laughs|whispers|pause)\]\s*/gi,
      '',
    );
  }

  const payload = isV3
    ? {
        text: finalText,
        model_id: resolvedModel,
        voice_settings: {
          stability: preset.v3Stability,
          similarity_boost: preset.similarity_boost,
          speed: preset.speed,
        },
      }
    : {
        text: finalText,
        model_id: resolvedModel,
        voice_settings: {
          stability: preset.stability,
          similarity_boost: preset.similarity_boost,
          style: preset.style,
          use_speaker_boost: true,
          speed: preset.speed,
        },
        ...(previousText ? { previous_text: previousText } : {}),
        ...(nextText ? { next_text: nextText } : {}),
      };

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    resolvedVoice,
  )}?output_format=mp3_44100_128`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    const detail =
      errJson?.detail?.message ||
      errJson?.detail ||
      `ElevenLabs TTS failed with HTTP ${res.status}`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }

  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

const AGENT_FILES = {
  agent: {
    id: 'agent',
    label: 'AGENT.md (Global Rules)',
    relPath: 'AGENT.md',
  },
  'story-writer': {
    id: 'story-writer',
    label: 'story-writer.md',
    relPath: 'scripts/agents/story-writer.md',
  },
  'dialog-creator': {
    id: 'dialog-creator',
    label: 'dialog-creator.md',
    relPath: 'scripts/agents/dialog-creator.md',
  },
};

function readAgentFileSafe(id) {
  const entry = AGENT_FILES[id];
  if (!entry) return '';
  const abs = path.resolve(process.cwd(), entry.relPath);
  if (!fs.existsSync(abs)) return '';
  return fs.readFileSync(abs, 'utf-8');
}

async function callLlmProvider({ provider, model, apiKey, systemPrompt, messages }) {
  const cleanMessages = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content.trim(),
    }));

  if (cleanMessages.length === 0) {
    throw new Error('At least one message is required.');
  }

  if (provider === 'gemini') {
    const key = (apiKey || getEnvVar('GEMINI_API_KEY')).trim();
    if (!key) {
      throw new Error(
        'Missing Gemini API key. Enter it in the UI or set GEMINI_API_KEY env var.',
      );
    }
    const targetModel = (model || 'gemini-2.5-flash').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(key)}`;
    const contents = cleanMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.7 },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini API returned HTTP ${res.status}`);
    }
    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || '')
        .join('')
        .trim() || '';
    if (!reply) throw new Error('Gemini returned an empty response.');
    return { reply, provider: 'gemini', model: targetModel };
  }

  if (provider === 'openai') {
    const key = (apiKey || getEnvVar('OPENAI_API_KEY')).trim();
    if (!key) {
      throw new Error(
        'Missing OpenAI API key. Enter it in the UI or set OPENAI_API_KEY env var.',
      );
    }
    const targetModel = (model || 'gpt-4o-mini').trim();
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: targetModel,
        temperature: 0.7,
        messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `OpenAI API returned HTTP ${res.status}`);
    }
    const reply = data?.choices?.[0]?.message?.content?.trim() || '';
    if (!reply) throw new Error('OpenAI returned an empty response.');
    return { reply, provider: 'openai', model: targetModel };
  }

  if (provider === 'ollama') {
    const targetModel = (model || 'llama3.2').trim();
    const res = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: targetModel,
        stream: false,
        messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Ollama returned HTTP ${res.status}`);
    }
    const reply = data?.message?.content?.trim() || '';
    if (!reply) throw new Error('Ollama returned an empty response.');
    return { reply, provider: 'ollama', model: targetModel };
  }

  throw new Error(`Unsupported LLM provider: ${provider}`);
}

const TTS_EMOTION_PRESETS = {
  neutral: { rate: '+0%', pitch: '+0Hz', volume: '+0%' },
  happy: { rate: '+8%', pitch: '+6Hz', volume: '+0%' },
  excited: { rate: '+14%', pitch: '+12Hz', volume: '+6%' },
  curious: { rate: '+2%', pitch: '+5Hz', volume: '+0%' },
  surprised: { rate: '+10%', pitch: '+14Hz', volume: '+5%' },
  confident: { rate: '+4%', pitch: '-2Hz', volume: '+3%' },
  panicked: { rate: '+20%', pitch: '+8Hz', volume: '+4%' },
  crying: { rate: '-10%', pitch: '-8Hz', volume: '+0%' },
};

const TTS_VOICES = [
  { id: 'hi-IN-MadhurNeural', label: 'Madhur (Hindi Male)', lang: 'hi' },
  { id: 'hi-IN-SwaraNeural', label: 'Swara (Hindi Female)', lang: 'hi' },
  { id: 'en-IN-PrabhatNeural', label: 'Prabhat (Indian EN Male)', lang: 'en' },
  { id: 'en-IN-NeerjaNeural', label: 'Neerja (Indian EN Female)', lang: 'en' },
  { id: 'en-US-GuyNeural', label: 'Guy (US EN Male)', lang: 'en' },
  { id: 'en-US-AriaNeural', label: 'Aria (US EN Female)', lang: 'en' },
  { id: 'en-US-AnaNeural', label: 'Ana (Playful Cartoon EN)', lang: 'en' },
];

function synthesizePreviewMp3({ text, voice, emotion, rate, pitch }) {
  return new Promise((resolve, reject) => {
    const tmpPath = path.join(
      os.tmpdir(),
      `doodle-tts-preview-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.mp3`,
    );
    const args = [
      TTS_PREVIEW_SCRIPT,
      '--text',
      text,
      '--voice',
      voice,
      '--emotion',
      emotion,
      '--output',
      tmpPath,
    ];
    if (rate) args.push(`--rate=${rate}`);
    if (pitch) args.push(`--pitch=${pitch}`);

    const proc = spawn('python', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    proc.on('error', (err) => {
      reject(new Error(`Failed to start python: ${err.message}`));
    });
    proc.on('close', (code) => {
      if (code !== 0) {
        try { fs.unlinkSync(tmpPath); } catch {}
        reject(new Error(stderr.trim() || `tts-preview.py exited with ${code}`));
        return;
      }
      try {
        const audioBytes = fs.readFileSync(tmpPath);
        fs.unlinkSync(tmpPath);
        resolve(audioBytes);
      } catch (err) {
        reject(err);
      }
    });
  });
}

fs.mkdirSync(RECORDINGS_DIR, { recursive: true });

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, status, data) {
  setCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function encodeFramesWithFfmpeg({
  fps,
  outputPath,
  targetWidth,
  targetHeight,
  resolvedAudioPath,
  durationSec,
  onReady,
}) {
  return new Promise((resolve, reject) => {
    const scaleFilter =
      targetWidth && targetHeight
        ? `scale=${targetWidth}:${targetHeight}:flags=lanczos,pad=ceil(iw/2)*2:ceil(ih/2)*2`
        : 'pad=ceil(iw/2)*2:ceil(ih/2)*2';

    const args = [
      '-y',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-framerate',
      String(fps),
      '-i',
      '-',
    ];

    if (resolvedAudioPath) {
      args.push('-i', resolvedAudioPath);
    }

    args.push(
      '-vf',
      scaleFilter,
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '14',
      '-pix_fmt',
      'yuv420p',
    );

    if (resolvedAudioPath) {
      args.push(
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-t',
        String(durationSec),
      );
    }

    args.push('-movflags', '+faststart', outputPath);

    const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderr = '';

    ff.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    ff.on('error', (err) => {
      reject(new Error(`Failed to start ffmpeg: ${err.message}`));
    });

    ff.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-500)}`));
      }
    });

    onReady(ff.stdin).catch((err) => {
      ff.kill('SIGKILL');
      reject(err);
    });
  });
}

async function recordArea({
  url,
  viewport,
  clip,
  fps,
  durationSec,
  ratio,
  audioPath,
}) {
  const safeFps = ALLOWED_FPS.has(Number(fps)) ? Number(fps) : 30;
  // Support 1-minute to 4-minute YouTube Shorts (up to 240s)
  const safeDuration = Math.min(240, Math.max(1, Number(durationSec) || 6));
  const totalFrames = Math.round(safeFps * safeDuration);

  let resolvedAudioPath = null;
  if (typeof audioPath === 'string' && audioPath.trim()) {
    const workspaceRoot = path.resolve(process.cwd());
    const candidate = path.resolve(workspaceRoot, audioPath.trim());
    if (
      !candidate.startsWith(workspaceRoot + path.sep) &&
      candidate !== workspaceRoot
    ) {
      throw new Error('audioPath must be inside the project workspace.');
    }
    if (!fs.existsSync(candidate)) {
      throw new Error(`Audio file not found: ${audioPath}`);
    }
    resolvedAudioPath = candidate;
  }

  const safeViewport = {
    width: Math.max(320, Math.round(Number(viewport?.width) || 1280)),
    height: Math.max(320, Math.round(Number(viewport?.height) || 800)),
  };

  const safeClip = {
    x: Math.max(0, Math.round(Number(clip?.x) || 0)),
    y: Math.max(0, Math.round(Number(clip?.y) || 0)),
    width: Math.max(18, Math.round(Number(clip?.width) || 360)),
    height: Math.max(28, Math.round(Number(clip?.height) || 640)),
  };

  // Clamp clip inside viewport
  safeClip.width = Math.min(safeClip.width, safeViewport.width - safeClip.x);
  safeClip.height = Math.min(safeClip.height, safeViewport.height - safeClip.y);

  // Render at high DPI so the cropped 9:16 (1080x1920) or 9:14 (1080x1680) area is razor sharp
  const targetWidth = 1080;
  const targetHeight = ratio === '9:14' ? 1680 : 1920;
  const deviceScaleFactor = Math.min(
    4,
    Math.max(2, Math.ceil(targetWidth / safeClip.width)),
  );

  const filename = `yt-short-${safeFps}fps-${Date.now()}.mp4`;
  const outputPath = path.join(RECORDINGS_DIR, filename);

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: safeViewport,
      deviceScaleFactor,
    });
    const page = await context.newPage();

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts?.ready);

    // Pause CSS animations so we can step every frame deterministically at exact FPS
    await page.evaluate(() => {
      for (const anim of document.getAnimations()) {
        anim.pause();
      }
    });

    await encodeFramesWithFfmpeg({
      fps: safeFps,
      outputPath,
      targetWidth,
      targetHeight,
      resolvedAudioPath,
      durationSec: safeDuration,
      onReady: async (stdin) => {
        const logInterval = Math.max(30, Math.round(totalFrames / 20));
        for (let frame = 0; frame < totalFrames; frame++) {
          const timeMs = (frame / safeFps) * 1000;

          await page.evaluate((t) => {
            if (typeof window.__setRecordTime === 'function') {
              window.__setRecordTime(t);
            }
            for (const anim of document.getAnimations()) {
              anim.pause();
              anim.currentTime = t;
            }
          }, timeMs);

          const pngBuffer = await page.screenshot({
            type: 'png',
            clip: safeClip,
          });

          if (!stdin.write(pngBuffer)) {
            await new Promise((r) => stdin.once('drain', r));
          }

          if ((frame + 1) % logInterval === 0 || frame + 1 === totalFrames) {
            const pct = (((frame + 1) / totalFrames) * 100).toFixed(0);
            console.log(
              `[recorder] Progress: ${frame + 1}/${totalFrames} frames (${pct}%)`,
            );
          }
        }
        stdin.end();
      },
    });

    return { outputPath, filename, fps: safeFps, totalFrames };
  } finally {
    await browser.close();
  }
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    sendJson(res, 200, { ok: true, allowedFps: [30, 45, 60] });
    return;
  }

  if (req.method === 'GET' && req.url === '/api/tts/presets') {
    sendJson(res, 200, {
      voices: TTS_VOICES,
      emotions: TTS_EMOTION_PRESETS,
      elevenlabsModels: ELEVENLABS_MODELS,
      elevenlabsEmotions: ELEVENLABS_EMOTION_MAP,
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/api/elevenlabs/status') {
    const key = getEnvVar('ELEVENLABS_API_KEY');
    const masked =
      key.length > 8 ? `${key.slice(0, 4)}...${key.slice(-4)}` : key ? 'set' : null;
    sendJson(res, 200, {
      configured: Boolean(key),
      maskedKey: masked,
      defaultVoiceId: getEnvVar('ELEVENLABS_VOICE_ID', 'd0grukerEzs069eKIauC'),
      defaultModelId: getEnvVar('ELEVENLABS_MODEL_ID', 'eleven_v3'),
      models: ELEVENLABS_MODELS,
      emotions: ELEVENLABS_EMOTION_MAP,
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/elevenlabs/config') {
    try {
      const body = await readJsonBody(req);
      const updates = {};
      if (typeof body?.apiKey === 'string' && body.apiKey.trim()) {
        updates.ELEVENLABS_API_KEY = body.apiKey.trim();
      }
      if (typeof body?.defaultVoiceId === 'string' && body.defaultVoiceId.trim()) {
        updates.ELEVENLABS_VOICE_ID = body.defaultVoiceId.trim();
      }
      if (typeof body?.defaultModelId === 'string' && body.defaultModelId.trim()) {
        updates.ELEVENLABS_MODEL_ID = body.defaultModelId.trim();
      }
      upsertDotEnvVars(updates);
      const key = getEnvVar('ELEVENLABS_API_KEY');
      sendJson(res, 200, {
        ok: true,
        configured: Boolean(key),
        maskedKey:
          key.length > 8 ? `${key.slice(0, 4)}...${key.slice(-4)}` : key ? 'set' : null,
        defaultVoiceId: getEnvVar('ELEVENLABS_VOICE_ID', 'd0grukerEzs069eKIauC'),
        defaultModelId: getEnvVar('ELEVENLABS_MODEL_ID', 'eleven_v3'),
      });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || 'Failed to save .env config.' });
    }
    return;
  }

  if (req.method === 'GET' && req.url === '/api/elevenlabs/voices') {
    try {
      const voices = await fetchElevenLabsVoices();
      sendJson(res, 200, { voices });
    } catch (err) {
      sendJson(res, 400, { error: err?.message || 'Failed to fetch ElevenLabs voices.' });
    }
    return;
  }

  if (req.method === 'POST' && req.url === '/api/elevenlabs/preview') {
    try {
      const body = await readJsonBody(req);
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (!text) {
        sendJson(res, 400, { error: 'Text is required.' });
        return;
      }
      if (text.length > 1500) {
        sendJson(res, 400, { error: 'Preview text must be 1500 characters or fewer.' });
        return;
      }
      const audioBytes = await synthesizeElevenLabsMp3({
        text,
        voiceId: body?.voiceId,
        modelId: body?.modelId,
        emotion: body?.emotion || 'neutral',
        autoTag: body?.autoTag !== false,
        previousText: body?.previousText,
        nextText: body?.nextText,
        overrideApiKey: body?.apiKey,
      });
      setCorsHeaders(res);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBytes.length,
        'Cache-Control': 'no-store',
      });
      res.end(audioBytes);
    } catch (err) {
      console.error('[elevenlabs-preview] Error:', err);
      sendJson(res, 500, { error: err?.message || 'ElevenLabs TTS preview failed.' });
    }
    return;
  }

  if (req.method === 'GET' && req.url === '/api/agents') {
    try {
      const files = Object.values(AGENT_FILES).map((meta) => ({
        ...meta,
        content: readAgentFileSafe(meta.id),
      }));
      sendJson(res, 200, {
        files,
        envKeys: {
          gemini: Boolean(process.env.GEMINI_API_KEY),
          openai: Boolean(process.env.OPENAI_API_KEY),
        },
      });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || 'Failed to read agent files.' });
    }
    return;
  }

  const agentMatch = req.url?.match(/^\/api\/agents\/(agent|story-writer|dialog-creator)$/);
  if (agentMatch && req.method === 'PUT') {
    const id = agentMatch[1];
    try {
      const body = await readJsonBody(req);
      if (typeof body?.content !== 'string') {
        sendJson(res, 400, { error: 'Missing string field: content' });
        return;
      }
      const meta = AGENT_FILES[id];
      const abs = path.resolve(process.cwd(), meta.relPath);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, body.content, 'utf-8');
      sendJson(res, 200, { ok: true, id, relPath: meta.relPath });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || 'Failed to save agent file.' });
    }
    return;
  }

  if (req.method === 'POST' && req.url === '/api/llm/chat') {
    try {
      const body = await readJsonBody(req);
      const agentId =
        body?.agentId === 'dialog-creator' ? 'dialog-creator' : 'story-writer';
      const provider =
        body?.provider === 'openai' || body?.provider === 'ollama'
          ? body.provider
          : 'gemini';

      const globalRules = readAgentFileSafe('agent');
      const roleRules = readAgentFileSafe(agentId);
      const systemPrompt = [globalRules, roleRules].filter(Boolean).join('\n\n---\n\n');

      const result = await callLlmProvider({
        provider,
        model: body?.model,
        apiKey: body?.apiKey,
        systemPrompt,
        messages: body?.messages,
      });

      sendJson(res, 200, { ...result, agentId });
    } catch (err) {
      console.error('[llm-chat] Error:', err);
      sendJson(res, 500, { error: err?.message || 'LLM request failed.' });
    }
    return;
  }

  const dialogueMatch = req.url?.match(/^\/api\/dialogue\/(v2-hi|hi|en)(\/generate)?$/);
  if (dialogueMatch) {
    const slug = dialogueMatch[1];
    const isGenerate = Boolean(dialogueMatch[2]);
    const scriptPath = path.resolve(
      process.cwd(),
      'scripts',
      'dialogue',
      `container-water-${slug}.json`,
    );

    if (req.method === 'GET' && !isGenerate) {
      try {
        const raw = fs.readFileSync(scriptPath, 'utf-8');
        sendJson(res, 200, JSON.parse(raw));
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Failed to read dialogue script.' });
      }
      return;
    }

    if (req.method === 'PUT' && !isGenerate) {
      try {
        const body = await readJsonBody(req);
        if (!Array.isArray(body?.lines)) {
          sendJson(res, 400, { error: 'Invalid dialogue JSON: missing lines array.' });
          return;
        }
        fs.writeFileSync(scriptPath, JSON.stringify(body, null, 2) + '\n', 'utf-8');
        sendJson(res, 200, { ok: true, saved: `scripts/dialogue/container-water-${slug}.json` });
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Failed to save dialogue script.' });
      }
      return;
    }

    if (req.method === 'POST' && isGenerate) {
      try {
        const body = await readJsonBody(req).catch(() => ({}));
        const engine =
          body?.engine === 'elevenlabs' || body?.engine === 'gemini'
            ? body.engine
            : 'edge';
        const genScript = path.resolve(process.cwd(), 'scripts', 'generate-voices.py');
        const pyArgs = [genScript, scriptPath, '--engine', engine];
        if (typeof body?.voiceId === 'string' && body.voiceId.trim()) {
          pyArgs.push('--elevenlabs-voice', body.voiceId.trim());
        }
        if (typeof body?.modelId === 'string' && body.modelId.trim()) {
          pyArgs.push('--elevenlabs-model', body.modelId.trim());
        }

        const out = await new Promise((resolve, reject) => {
          const proc = spawn('python', pyArgs, {
            stdio: ['ignore', 'pipe', 'pipe'],
            env: { ...process.env, ...loadDotEnvMap() },
          });
          let stdout = '';
          let stderr = '';
          proc.stdout.on('data', (c) => (stdout += c.toString()));
          proc.stderr.on('data', (c) => (stderr += c.toString()));
          proc.on('error', (err) => reject(err));
          proc.on('close', (code) => {
            if (code === 0) resolve(stdout);
            else reject(new Error(stderr.trim() || `generate-voices.py exited with ${code}`));
          });
        });
        sendJson(res, 200, {
          ok: true,
          engine,
          audioFile: `public/audio/container-water-${slug}.mp3`,
          log: out.slice(-1500),
        });
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Voice generation failed.' });
      }
      return;
    }
  }

  if (req.method === 'POST' && req.url === '/api/tts/preview') {
    try {
      const body = await readJsonBody(req);
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text) {
        sendJson(res, 400, { error: 'Text is required.' });
        return;
      }
      if (text.length > 600) {
        sendJson(res, 400, { error: 'Preview text must be 600 characters or fewer.' });
        return;
      }
      const voice =
        typeof body.voice === 'string' && body.voice.trim()
          ? body.voice.trim()
          : 'hi-IN-MadhurNeural';
      const emotion =
        typeof body.emotion === 'string' && body.emotion in TTS_EMOTION_PRESETS
          ? body.emotion
          : 'neutral';
      const rate =
        typeof body.rate === 'string' && /^[+-]\d+%$/.test(body.rate.trim())
          ? body.rate.trim()
          : undefined;
      const pitch =
        typeof body.pitch === 'string' && /^[+-]\d+Hz$/.test(body.pitch.trim())
          ? body.pitch.trim()
          : undefined;

      const audioBytes = await synthesizePreviewMp3({
        text,
        voice,
        emotion,
        rate,
        pitch,
      });

      setCorsHeaders(res);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBytes.length,
        'Cache-Control': 'no-store',
      });
      res.end(audioBytes);
    } catch (err) {
      console.error('[tts-preview] Error:', err);
      sendJson(res, 500, { error: err?.message || 'TTS preview failed' });
    }
    return;
  }

  if (req.method === 'POST' && req.url === '/api/record') {
    try {
      const body = await readJsonBody(req);
      if (!body.url || !body.clip) {
        sendJson(res, 400, { error: 'Missing required fields: url, clip' });
        return;
      }

      console.log(
        `[recorder] Starting ${body.fps} FPS recording (${body.durationSec}s) clip=${JSON.stringify(body.clip)}`,
      );

      const result = await recordArea(body);
      const videoBytes = fs.readFileSync(result.outputPath);

      res.writeHead(200, {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'X-Recording-File': result.filename,
        'Content-Length': videoBytes.length,
      });
      res.end(videoBytes);
      console.log(`[recorder] Saved ${result.filename} (${result.totalFrames} frames)`);
    } catch (err) {
      console.error('[recorder] Error:', err);
      sendJson(res, 500, { error: err?.message || 'Recording failed' });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Playwright 9:14 recorder listening on http://localhost:${PORT}`);
});
