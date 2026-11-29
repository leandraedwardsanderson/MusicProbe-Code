import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GeminiHttpError,
  generateArtistDossier,
  runMusicChat,
  summarizeNewsForSinglePagePdf,
} from './server/gemini.ts';
import { searchArtistSuggestions } from './server/musicApi.ts';
import type { ArtistPageData, ChatMessage, NewsStory, SearchPreferences } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/artists/suggest', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const genre = typeof req.query.genre === 'string' ? req.query.genre : undefined;
      const suggestions = await searchArtistSuggestions(q, genre);
      res.json({ suggestions });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load suggestions';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/artists/image-proxy', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
      if (!rawUrl) {
        res.status(400).json({ error: 'Image URL is required.' });
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'Invalid URL.' });
        return;
      }

      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        res.status(400).json({ error: 'Unsupported URL protocol.' });
        return;
      }

      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '::1' ||
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('169.254.') ||
        host.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        host.endsWith('.internal') ||
        host.endsWith('.local')
      ) {
        res.status(403).json({ error: 'Disallowed image host.' });
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const upstream = await fetch(parsed.toString(), {
          signal: controller.signal,
          headers: { 'User-Agent': 'MusicProbe/1.0' },
        });
        if (!upstream.ok) {
          res.status(502).json({ error: 'Unable to fetch image.' });
          return;
        }
        const contentType = upstream.headers.get('content-type') || '';
        if (!contentType.startsWith('image/')) {
          res.status(400).json({ error: 'Upstream resource is not an image.' });
          return;
        }
        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength > 8 * 1024 * 1024) {
          res.status(413).json({ error: 'Image exceeds size limit.' });
          return;
        }
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(Buffer.from(arrayBuf));
      } finally {
        clearTimeout(timer);
      }
    } catch {
      res.status(502).json({ error: 'Failed to proxy image.' });
    }
  });

  app.post('/api/artists/generate', async (req, res) => {
    try {
      const { artistName, genre, preferences, customInstructions } = req.body as {
        artistName?: string;
        genre?: string;
        preferences?: SearchPreferences;
        customInstructions?: string;
      };

      if (!artistName || !artistName.trim()) {
        res.status(400).json({ error: 'Please provide an artist name.' });
        return;
      }

      const defaultPrefs: SearchPreferences = {
        pictures: true,
        topTracks: true,
        biography: true,
        latestNews: true,
        tourDates: true,
        albumReleases: true,
        socialMedia: true,
        personalProjects: true,
      };

      const data = await generateArtistDossier(
        artistName.trim(),
        genre,
        preferences ?? defaultPrefs,
        customInstructions
      );
      res.json({ artistPage: data });
    } catch (error) {
      console.error('Error generating artist page:', error);
      const status = error instanceof GeminiHttpError ? error.statusCode : 500;
      const message =
        error instanceof Error ? error.message : 'Failed to generate artist page.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/artists/summarize-news', async (req, res) => {
    try {
      const { artistName, stories, maxWordsPerStory } = req.body as {
        artistName?: string;
        stories?: NewsStory[];
        maxWordsPerStory?: number;
      };

      if (!artistName || !Array.isArray(stories) || stories.length === 0) {
        res.status(400).json({ error: 'Artist name and stories are required.' });
        return;
      }

      const summarizedStories = await summarizeNewsForSinglePagePdf(
        artistName.trim(),
        stories,
        typeof maxWordsPerStory === 'number' ? maxWordsPerStory : 75
      );
      res.json({ stories: summarizedStories });
    } catch (error) {
      const status = error instanceof GeminiHttpError ? error.statusCode : 500;
      const message =
        error instanceof Error ? error.message : 'Failed to summarize news stories.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, currentArtistPage, currentPreferences } = req.body as {
        messages?: ChatMessage[];
        currentArtistPage?: ArtistPageData | null;
        currentPreferences?: SearchPreferences;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const defaultPrefs: SearchPreferences = {
        pictures: true,
        topTracks: true,
        biography: true,
        latestNews: true,
        tourDates: true,
        albumReleases: true,
        socialMedia: true,
        personalProjects: true,
      };

      const result = await runMusicChat(
        messages,
        currentArtistPage ?? null,
        currentPreferences ?? defaultPrefs
      );
      res.json(result);
    } catch (error) {
      console.error('Error in music chat:', error);
      const status = error instanceof GeminiHttpError ? error.statusCode : 500;
      const message = error instanceof Error ? error.message : 'Failed to process chat.';
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    // Fallback for SPA HTML if needed
    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        next();
        return;
      }
      try {
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MusicProbe server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
