import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const PORT = Number(process.env.RECORDER_PORT || 4300);
const RECORDINGS_DIR = path.resolve(process.cwd(), 'recordings');
const ALLOWED_FPS = new Set([30, 45, 60]);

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
