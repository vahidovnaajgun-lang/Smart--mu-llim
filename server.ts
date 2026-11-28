import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GoogleGenAI,
  Modality,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

const CACHE_DIR = '/tmp/dr-bot-tts-cache';
const ttsCache = new Map<string, string>();
const inflightTts = new Map<string, Promise<string | null>>();
let ttsModelsCooldownUntil = 0;

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const STYLE_BY_MOOD_AZ: Record<string, string> = {
  bright:
    'Native Azerbaijani speaker, friendly young male medical robot Dr. Bot, clear natural Azerbaijani pronunciation, cheerful and warm tone for schoolchildren',
  warning:
    'Native Azerbaijani speaker, caring and serious educational robot doctor Dr. Bot, clear natural Azerbaijani pronunciation, calm attentive tone warning students about bad habits',
  celebration:
    'Native Azerbaijani speaker, joyful and encouraging robot doctor Dr. Bot, clear natural Azerbaijani pronunciation, proud celebratory tone',
};

const STYLE_BY_MOOD_EN: Record<string, string> = {
  bright:
    'Native English speaker, friendly young male medical robot Doctor Bot, clear natural pronunciation, cheerful and warm tone for schoolchildren',
  warning:
    'Native English speaker, caring and serious educational robot doctor Doctor Bot, clear natural pronunciation, calm attentive tone warning students about bad habits',
  celebration:
    'Native English speaker, joyful and encouraging robot doctor Doctor Bot, clear natural pronunciation, proud celebratory tone',
};

function pcmToWavBase64(pcm: Buffer, sampleRate = 24000): string {
  const header = Buffer.alloc(44);
  const dataSize = pcm.length;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcm]).toString('base64');
}

async function synthesizeWithGeminiLive(
  ai: GoogleGenAI,
  text: string,
  mood: string,
  lang: 'en' | 'az',
): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const pcmChunks: Buffer[] = [];
    let settled = false;
    let sessionRef: Awaited<ReturnType<typeof ai.live.connect>> | null = null;

    const finish = (result: string | null, err?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        sessionRef?.close();
      } catch {
        // Ignore close errors
      }
      if (err) reject(err);
      else resolve(result);
    };

    const timer = setTimeout(() => {
      if (pcmChunks.length > 0) {
        finish(pcmToWavBase64(Buffer.concat(pcmChunks)));
      } else {
        finish(null);
      }
    }, 15_000);

    const systemInstruction =
      lang === 'en'
        ? `${
            mood === 'warning'
              ? 'You are Doctor Bot, a caring and serious school health robot.'
              : mood === 'celebration'
                ? 'You are Doctor Bot, a joyful and encouraging school health robot.'
                : 'You are Doctor Bot, a friendly and cheerful school health robot.'
          } Read aloud the exact English sentence provided by the user clearly and naturally, without adding any extra words, greetings, or commentary.`
        : `${
            mood === 'warning'
              ? 'Sən Doktor Bot adlı qayğıkeş və ciddi məktəb həkimi robotsan.'
              : mood === 'celebration'
                ? 'Sən Doktor Bot adlı şən və ruhlandırıcı məktəb həkimi robotsan.'
                : 'Sən Doktor Bot adlı mehriban və gülərüz məktəb həkimi robotsan.'
          } Sənə verilən Azərbaycan dilindəki mətni yalnız olduğu kimi, aydın və təmiz Azərbaycan dili tələffüzü ilə ucadan oxu. Heç bir əlavə söz, salam və ya şərh artırma.`;

    const userPrompt =
      lang === 'en'
        ? `Read aloud only this exact English sentence:\n${text}`
        : `Yalnız bu Azərbaycan mətnini olduğu kimi səsləndir:\n${text}`;

    void ai.live
      .connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Puck' },
            },
          },
          systemInstruction,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const parts = message.serverContent?.modelTurn?.parts ?? [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
              }
            }
            if (message.serverContent?.turnComplete) {
              if (pcmChunks.length > 0) {
                finish(pcmToWavBase64(Buffer.concat(pcmChunks)));
              } else {
                finish(null);
              }
            }
          },
          onerror: (err: unknown) => {
            if (pcmChunks.length > 0) {
              finish(pcmToWavBase64(Buffer.concat(pcmChunks)));
            } else {
              finish(null, err);
            }
          },
          onclose: () => {
            if (!settled) {
              if (pcmChunks.length > 0) {
                finish(pcmToWavBase64(Buffer.concat(pcmChunks)));
              } else {
                finish(null);
              }
            }
          },
        },
      })
      .then((session) => {
        sessionRef = session;
        if (settled) {
          try {
            session.close();
          } catch {
            // Ignore
          }
          return;
        }
        session.sendClientContent({
          turns: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          turnComplete: true,
        });
      })
      .catch((err) => {
        finish(null, err);
      });
  });
}

async function readDiskCache(hash: string): Promise<string | null> {
  try {
    const filePath = path.join(CACHE_DIR, `${hash}.b64`);
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return null;
  }
}

async function writeDiskCache(hash: string, base64: string): Promise<void> {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(path.join(CACHE_DIR, `${hash}.b64`), base64, 'utf8');
  } catch {
    // Ignore disk cache write failures
  }
}

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const body = req.body as { text?: unknown; mood?: unknown; lang?: unknown };
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const lang: 'en' | 'az' =
      body?.lang === 'az' ||
      (body?.lang !== 'en' && /[əğışöüçƏĞİŞÖÜÇ]/.test(text))
        ? 'az'
        : 'en';
    const styleMap = lang === 'en' ? STYLE_BY_MOOD_EN : STYLE_BY_MOOD_AZ;
    const mood =
      typeof body?.mood === 'string' && styleMap[body.mood]
        ? body.mood
        : 'bright';

    if (!text) {
      res.status(400).json({ error: 'Mətn tələb olunur.' });
      return;
    }

    if (text.length > 600) {
      res.status(400).json({ error: 'Mətn çox uzundur.' });
      return;
    }

    const cacheKey = `${lang}:${mood}:${text}`;
    const hash = crypto.createHash('sha256').update(cacheKey).digest('hex');

    const memCached = ttsCache.get(cacheKey);
    if (memCached) {
      res.json({ audioBase64: memCached, mimeType: 'audio/wav', cached: true });
      return;
    }

    const diskCached = await readDiskCache(hash);
    if (diskCached) {
      ttsCache.set(cacheKey, diskCached);
      res.json({ audioBase64: diskCached, mimeType: 'audio/wav', cached: true });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'Səs xidməti konfiqurasiya edilməyib.' });
      return;
    }

    let pending = inflightTts.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const modelsToTry = [
          'gemini-3.8-flash-lite-tts',
          'gemini-3.8-flash-tts',
        ];
        let lastErr: unknown = null;

        if (Date.now() >= ttsModelsCooldownUntil) {
          let hit429 = false;
          for (const modelName of modelsToTry) {
            try {
              const response = await ai.models.generateContent({
                model: modelName,
                contents: [
                  {
                    role: 'user',
                    parts: [
                      {
                        text,
                        speechMetadata: {
                          style: styleMap[mood],
                        },
                      },
                    ],
                  },
                ],
                config: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: 'Puck' },
                    },
                  },
                },
              });
              const audio =
                response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
              if (audio) return audio;
            } catch (err) {
              lastErr = err;
              const msg = err instanceof Error ? err.message : String(err);
              console.warn(`TTS model ${modelName} failed:`, msg.slice(0, 200));
              if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
                hit429 = true;
              } else if (!msg.includes('404') && !msg.includes('NOT_FOUND')) {
                throw err;
              }
            }
          }
          if (hit429) {
            ttsModelsCooldownUntil = Date.now() + 5 * 60_000;
          }
        }

        try {
          const liveAudio = await synthesizeWithGeminiLive(ai, text, mood, lang);
          if (liveAudio) return liveAudio;
        } catch (liveErr) {
          lastErr = liveErr;
          const msg = liveErr instanceof Error ? liveErr.message : String(liveErr);
          console.warn('Gemini Live audio synthesis failed:', msg.slice(0, 200));
        }

        if (lastErr) throw lastErr;
        return null;
      })();
      inflightTts.set(cacheKey, pending);
    }

    let base64Audio: string | null = null;
    try {
      base64Audio = await pending;
    } finally {
      inflightTts.delete(cacheKey);
    }

    if (!base64Audio) {
      res.status(502).json({ error: 'Səs sintez edilə bilmədi.' });
      return;
    }

    ttsCache.set(cacheKey, base64Audio);
    void writeDiskCache(hash, base64Audio);
    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav', cached: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('TTS error:', message);
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Səs limiti müvəqqəti dolub, bir neçə saniyə sonra yenidən cəhd edin.',
      });
      return;
    }
    res.status(500).json({ error: 'Səs yaradılarkən xəta baş verdi.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dr. Bot server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
