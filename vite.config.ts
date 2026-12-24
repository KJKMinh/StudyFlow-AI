import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { defineConfig, type Plugin } from 'vite';

function ttsMiddlewareHandler(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
) {
  if (!req.url || !req.url.startsWith('/api/tts')) {
    return next();
  }

  void (async () => {
    try {
      const urlObj = new URL(req.url!, 'http://localhost');
      const rawText = (urlObj.searchParams.get('text') || '').trim();
      const lang = (urlObj.searchParams.get('lang') || 'vi').replace(/[^a-zA-Z-]/g, '') || 'vi';

      if (!rawText) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Missing text parameter' }));
        return;
      }

      // Clamp to Google TTS safe limit
      const text = rawText.slice(0, 200);
      const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;

      const upstream = await fetch(googleUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });

      if (!upstream.ok) {
        res.statusCode = upstream.status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: `Upstream TTS error: ${upstream.status}` }));
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Length', String(buffer.length));
      res.end(buffer);
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'TTS proxy failed',
        }),
      );
    }
  })();
}

function ttsProxyPlugin(): Plugin {
  return {
    name: 'studyflow-tts-proxy',
    configureServer(server) {
      server.middlewares.use(ttsMiddlewareHandler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(ttsMiddlewareHandler);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ttsProxyPlugin()],
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
  server: { hmr: process.env.DISABLE_HMR !== 'true' },
});
