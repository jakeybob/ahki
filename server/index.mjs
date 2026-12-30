// Tiny API server so keys never reach the browser. In production it also serves the
// built app from dist/ (in development Vite does that).
//   POST /api/tts       { text, voice: 'male'|'female', rate }  → audio/mpeg   (Azure Speech)
//   POST /api/roleplay  { scenario, persona, vocab, history }    → { reply, english, hints } (Claude)
//
// No dependencies beyond Node 20+. Reads keys from .env (see .env.example).

import { createServer } from 'node:http';
import { createReadStream, readFileSync, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';

// ── minimal .env loader ───────────────────────────────────────────────────
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const PORT = Number(process.env.API_PORT ?? 8787);
const { AZURE_SPEECH_KEY, AZURE_SPEECH_REGION = 'uksouth', ANTHROPIC_API_KEY } = process.env;
const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5';

// Azure's Arabic (Jordan) neural voices.
const VOICES = { male: 'ar-JO-TaimNeural', female: 'ar-JO-SanaNeural' };

// Small in-memory cache: replaying the same phrase shouldn't cost another call.
const ttsCache = new Map();

const escapeXml = (s) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

async function tts({ text, voice = 'male', rate = 1 }) {
  if (!AZURE_SPEECH_KEY) throw Object.assign(new Error('AZURE_SPEECH_KEY not set'), { status: 501 });
  const key = `${voice}|${rate}|${text}`;
  if (ttsCache.has(key)) return ttsCache.get(key);

  const pct = Math.round((rate - 1) * 100);
  const ssml = `<speak version="1.0" xml:lang="ar-JO"><voice name="${VOICES[voice] ?? VOICES.male}">` +
    `<prosody rate="${pct >= 0 ? '+' : ''}${pct}%">${escapeXml(text)}</prosody></voice></speak>`;

  const res = await fetch(`https://${AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': AZURE_SPEECH_KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'jordanian-arabic-app',
    },
    body: ssml,
  });
  if (!res.ok) throw Object.assign(new Error(`Azure TTS ${res.status}: ${await res.text()}`), { status: 502 });
  const audio = Buffer.from(await res.arrayBuffer());
  ttsCache.set(key, audio);
  return audio;
}

// ── Role-play ─────────────────────────────────────────────────────────────
const systemPrompt = ({ persona, vocab }) => `You are role-playing to help an English-speaking tourist practise spoken Jordanian Arabic (Ammani/Levantine) before a trip to Jordan.

Character: ${persona}

Rules:
- Speak ONLY colloquial Jordanian Arabic, never Modern Standard Arabic and never Egyptian. Use: شو not ماذا, وين not أين, بدي not أريد, هلأ not الآن, مش not ليس, رح not سوف, كتير not جدا, هادا not هذا, في not يوجد.
- Keep each turn to one or two short sentences. The learner is a beginner.
- Prefer words from this list the learner already knows: ${vocab.join(', ') || '(none yet)'}. Introduce at most one new word per turn.
- Stay in character. If the learner writes English, reply in Jordanian Arabic anyway, but keep it simple.

Return ONLY a JSON object, no prose around it:
{"reply": "<your line in Arabic script>", "arabizi": "<the same line in Arabizi: 2=ء 3=ع 7=ح, kh, gh, sh>", "english": "<translation>", "hint": "<one short tip in English on how the learner could answer>"}`;

async function roleplay({ persona, vocab = [], history = [], retryNote }) {
  if (!ANTHROPIC_API_KEY) throw Object.assign(new Error('ANTHROPIC_API_KEY not set'), { status: 501 });
  // The character speaks first, but the API needs a user turn to open with.
  const messages = [{ role: 'user', content: '(The learner approaches you. Start the conversation.)' }, ...history.map((m) => ({ ...m }))];
  // A retry rides on the last learner turn rather than adding a second user turn.
  if (retryNote) messages[messages.length - 1].content += `\n\n[Correction for you, not the learner: ${retryNote}]`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    // Thinking is off: a short in-character line doesn't need it, and it both slows the reply
    // and counts against max_tokens (at 400 it could leave no room for the JSON at all).
    body: JSON.stringify({ model: MODEL, max_tokens: 1000, thinking: { type: 'between_tools' }, system: systemPrompt({ persona, vocab }), messages }),
  });
  if (!res.ok) throw Object.assign(new Error(`Claude ${res.status}: ${await res.text()}`), { status: 502 });
  const data = await res.json();
  const text = data.content?.find((b) => b.type === 'text')?.text ?? '';
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  try {
    return JSON.parse(json);
  } catch {
    throw Object.assign(new Error(`Claude returned no usable reply (stop_reason: ${data.stop_reason})`), { status: 502 });
  }
}

// ── Built app ─────────────────────────────────────────────────────────────
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg',
};

/** The file in dist/ for a request URL, or null if there isn't one. */
async function findFile(url) {
  try {
    const path = decodeURIComponent(url.split('?')[0]);
    const file = join(DIST, path === '/' ? 'index.html' : path);
    if (!file.startsWith(DIST + sep)) return null;
    const info = await stat(file);
    return info.isFile() ? { file, size: info.size } : null;
  } catch {
    return null; // missing file or malformed URL
  }
}

async function serveFile(req, res) {
  const found = await findFile(req.url);
  if (!found) return res.writeHead(404).end();
  const { file, size } = found;
  const headers = {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    // Vite puts a content hash in asset names, so those never change. The rest must be rechecked.
    'Cache-Control': file.startsWith(join(DIST, 'assets') + sep) ? 'public, max-age=31536000, immutable' : 'no-cache',
    'Accept-Ranges': 'bytes',
  };

  // Safari only plays audio files from servers that answer range requests.
  let start = 0, end = size - 1, status = 200;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else {
      start = Math.max(0, size - Number(range[2])); // "bytes=-500" means the last 500
    }
    if (start > end) return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }

  res.writeHead(status, { ...headers, 'Content-Length': Math.max(0, end - start + 1) });
  if (req.method === 'HEAD' || size === 0) return res.end();
  pipeline(createReadStream(file, { start, end }), res, () => { /* the browser went away */ });
}

// ── HTTP plumbing ─────────────────────────────────────────────────────────
const readJson = (req) => new Promise((resolve, reject) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
});

createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url === '/api/tts') {
      const audio = await tts(await readJson(req));
      res.writeHead(200, { 'Content-Type': 'audio/mpeg' }).end(audio);
    } else if (req.method === 'POST' && req.url === '/api/roleplay') {
      // Await before writeHead, so a failure can still be reported with its own status.
      const reply = await roleplay(await readJson(req));
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply));
    } else if (req.url === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ tts: !!AZURE_SPEECH_KEY, roleplay: !!ANTHROPIC_API_KEY, model: MODEL }));
    } else if ((req.method === 'GET' || req.method === 'HEAD') && !req.url.startsWith('/api/')) {
      await serveFile(req, res);
    } else {
      res.writeHead(404).end();
    }
  } catch (err) {
    console.error(err.message);
    if (res.headersSent) return res.end();
    res.writeHead(err.status ?? 500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: err.message }));
  }
}).listen(PORT, () => console.log(`API on http://localhost:${PORT}  (tts: ${!!AZURE_SPEECH_KEY}, roleplay: ${!!ANTHROPIC_API_KEY})`));
