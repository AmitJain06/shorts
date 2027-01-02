import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = Number(process.env.RECORDER_PORT || 4300);
const RECORDINGS_DIR = path.resolve(process.cwd(), 'recordings');
const TTS_PREVIEW_SCRIPT = path.resolve(process.cwd(), 'scripts', 'tts-preview.py');
const ALLOWED_FPS = new Set([30, 45, 60]);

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
    });
    return;
  }

  const dialogueMatch = req.url?.match(/^\/api\/dialogue\/(hi|en)(\/generate)?$/);
  if (dialogueMatch) {
    const lang = dialogueMatch[1];
    const isGenerate = Boolean(dialogueMatch[2]);
    const scriptPath = path.resolve(
      process.cwd(),
      'scripts',
      'dialogue',
      `container-water-${lang}.json`,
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
        sendJson(res, 200, { ok: true, saved: `scripts/dialogue/container-water-${lang}.json` });
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Failed to save dialogue script.' });
      }
      return;
    }

    if (req.method === 'POST' && isGenerate) {
      try {
        const genScript = path.resolve(process.cwd(), 'scripts', 'generate-voices.py');
        const out = await new Promise((resolve, reject) => {
          const proc = spawn('python', [genScript, scriptPath], {
            stdio: ['ignore', 'pipe', 'pipe'],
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
          audioFile: `public/audio/container-water-${lang}.mp3`,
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
