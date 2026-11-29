import { FunctionDeclaration, GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ArtistPageData,
  ChatAction,
  ChatMessage,
  CustomSection,
  CustomSectionLink,
  FilterKey,
  MissingPreference,
  NewsStory,
  SearchPreferences,
} from '../src/types.ts';
import {
  type FetchedAlbumMedia,
  type FetchedNewsArticle,
  fetchArtistMedia,
  fetchArtistNewsArticles,
  fetchSpecificAlbumCover,
  fetchSpecificTrackPreview,
  isHomepageUrl,
} from './musicApi.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please verify it in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export class GeminiHttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function isRetryableError(err: unknown): boolean {
  if (err instanceof SyntaxError) return true;
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('INTERNAL') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT') ||
    lower.includes('high demand') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('timed out') ||
    lower.includes('fetch failed') ||
    lower.includes('network')
  );
}

function extractReadableMessage(raw: string): string {
  try {
    const firstBrace = raw.indexOf('{');
    if (firstBrace !== -1) {
      const parsed = JSON.parse(raw.slice(firstBrace)) as {
        error?: { message?: string };
        message?: string;
      };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    }
  } catch {
    // Ignore parse error
  }
  return raw;
}

function formatGeminiError(err: unknown): GeminiHttpError {
  const rawMsg = err instanceof Error ? err.message : String(err);
  const readable = extractReadableMessage(rawMsg);
  const lower = rawMsg.toLowerCase();

  if (
    rawMsg.includes('429') ||
    rawMsg.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new GeminiHttpError(
      429,
      'Gemini API quota or rate limit was exceeded (429). Please wait a moment and try again, or open Settings > Secrets to select a billing-enabled API key for higher quota.'
    );
  }
  if (rawMsg.includes('504') || lower.includes('timed out')) {
    return new GeminiHttpError(
      504,
      'The Gemini request timed out while researching this artist. Please try again.'
    );
  }
  if (
    rawMsg.includes('503') ||
    rawMsg.includes('UNAVAILABLE') ||
    lower.includes('high demand')
  ) {
    return new GeminiHttpError(
      503,
      'The Gemini service is temporarily experiencing high demand. Please wait a few seconds and try again.'
    );
  }
  if (rawMsg.includes('403') || rawMsg.includes('PERMISSION_DENIED')) {
    return new GeminiHttpError(
      403,
      'Gemini API permission denied (403). Please verify your API key in the Settings > Secrets panel.'
    );
  }
  if (rawMsg.includes('400') || rawMsg.includes('API_KEY_INVALID')) {
    return new GeminiHttpError(
      400,
      'Gemini API key appears invalid. Please check your key in the Settings > Secrets panel.'
    );
  }
  return new GeminiHttpError(
    500,
    readable || 'Unable to complete the request with Gemini right now.'
  );
}

function buildStreamingUrls(artistName: string, trackTitle: string, appleDirect?: string) {
  const q = encodeURIComponent(`${artistName} ${trackTitle}`);
  return {
    spotifyUrl: `https://open.spotify.com/search/${q}`,
    appleMusicUrl: appleDirect || `https://music.apple.com/us/search?term=${q}`,
    youtubeMusicUrl: `https://music.youtube.com/search?q=${q}`,
  };
}

interface GroundedSource {
  title: string;
  url: string;
}

interface ParsedDossierPayload {
  artistName: string;
  ageOrActiveYears: string;
  genre: string;
  origin: string;
  summary: string;
  biography: string;
  latestNews: Array<{
    paragraphs: string[];
    sourceName: string;
    sourceUrl: string;
    publishedDate?: string;
  }>;
  topTracks: Array<{ title: string; album?: string; duration?: string }>;
  hasTourDates: boolean;
  noTourDatesReason?: string;
  tourDates: Array<{
    date: string;
    venue: string;
    city: string;
    status: string;
  }>;
  albumReleases: Array<{
    title: string;
    year: string;
    releaseType?: 'Album' | 'EP';
    description: string;
  }>;
  socialMedia: Array<{ platform: string; handle?: string; url: string }>;
  hasPersonalProjects: boolean;
  noPersonalProjectsReason?: string;
  personalProjects: Array<{
    title: string;
    category: string;
    year?: string;
    description: string;
  }>;
  customSections?: CustomSection[];
}

const DOSSIER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    artistName: { type: Type.STRING },
    ageOrActiveYears: { type: Type.STRING },
    genre: { type: Type.STRING },
    origin: { type: Type.STRING },
    summary: { type: Type.STRING },
    biography: { type: Type.STRING },
    latestNews: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          paragraphs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sourceName: { type: Type.STRING },
          sourceUrl: { type: Type.STRING },
          publishedDate: { type: Type.STRING },
        },
        required: ['paragraphs', 'sourceName', 'sourceUrl'],
      },
    },
    topTracks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          album: { type: Type.STRING },
          duration: { type: Type.STRING },
        },
        required: ['title'],
      },
    },
    hasTourDates: { type: Type.BOOLEAN },
    noTourDatesReason: { type: Type.STRING },
    tourDates: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING },
          venue: { type: Type.STRING },
          city: { type: Type.STRING },
          status: { type: Type.STRING },
        },
        required: ['date', 'venue', 'city', 'status'],
      },
    },
    albumReleases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          year: { type: Type.STRING },
          releaseType: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['title', 'year', 'description'],
      },
    },
    socialMedia: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          platform: { type: Type.STRING },
          handle: { type: Type.STRING },
          url: { type: Type.STRING },
        },
        required: ['platform', 'url'],
      },
    },
    hasPersonalProjects: { type: Type.BOOLEAN },
    noPersonalProjectsReason: { type: Type.STRING },
    personalProjects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          year: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['title', 'category', 'description'],
      },
    },
    customSections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          links: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                url: { type: Type.STRING },
                subtitle: { type: Type.STRING },
              },
              required: ['label', 'url'],
            },
          },
        },
        required: ['title', 'content'],
      },
    },
  },
  required: [
    'artistName',
    'ageOrActiveYears',
    'genre',
    'origin',
    'summary',
    'biography',
    'latestNews',
    'topTracks',
    'hasTourDates',
    'tourDates',
    'albumReleases',
    'socialMedia',
    'hasPersonalProjects',
    'personalProjects',
  ],
};

function extractJsonObject(raw: string): ParsedDossierPayload {
  const trimmed = raw.trim();
  // Strip optional markdown code fences
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? candidate.slice(firstBrace, lastBrace + 1)
      : candidate;
  return JSON.parse(jsonSlice) as ParsedDossierPayload;
}

// Short-lived cache & in-flight deduplication to prevent duplicate quota usage
const dossierCache = new Map<
  string,
  { parsed: ParsedDossierPayload; groundedSources: GroundedSource[]; expiresAt: number }
>();
const inFlightDossiers = new Map<
  string,
  Promise<{ parsed: ParsedDossierPayload; groundedSources: GroundedSource[] }>
>();

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffDelay(attemptIndex: number): number {
  const base = 900 * Math.pow(1.75, attemptIndex);
  const jitter = Math.floor(Math.random() * 350);
  return Math.round(base + jitter);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`504 DEADLINE_EXCEEDED: ${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function fetchParsedDossierFromGemini(
  ai: GoogleGenAI,
  artistName: string,
  genreHint: string | undefined,
  customInstructions: string | undefined,
  newsArticles: FetchedNewsArticle[],
  discoveredReleases: FetchedAlbumMedia[]
): Promise<{ parsed: ParsedDossierPayload; groundedSources: GroundedSource[] }> {
  const cacheKey = `${artistName.toLowerCase()}::${(genreHint || '').toLowerCase()}::${(
    customInstructions || ''
  ).toLowerCase()}::v4`;
  const cached = dossierCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { parsed: cached.parsed, groundedSources: cached.groundedSources };
  }

  const existingInFlight = inFlightDossiers.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async () => {
    const todayStr = new Date().toISOString().slice(0, 10);

    const discoveredEps = discoveredReleases.filter((r) => r.releaseType === 'EP').slice(0, 6);
    const discoveredAlbums = discoveredReleases
      .filter((r) => r.releaseType !== 'EP')
      .slice(0, 6);
    const catalogContextBlock =
      discoveredEps.length > 0 || discoveredAlbums.length > 0
        ? `\n\nCATALOG RELEASES DISCOVERED FOR "${artistName}" (use these to make sure popular EPs are included alongside studio albums):\n- Studio Albums: ${
            discoveredAlbums.map((a) => `${a.title} (${a.year || 'N/A'})`).join(', ') || 'None listed'
          }\n- EPs: ${
            discoveredEps.map((e) => `${e.title} (${e.year || 'N/A'})`).join(', ') || 'None listed'
          }`
        : '';

    const newsContextBlock =
      newsArticles.length > 0
        ? `\n\nVERIFIED RECENT NEWS ARTICLES FOR "${artistName}" (use 2 to 3 of these exact articles for "latestNews" and preserve their exact "articleUrl", "sourceName", and "publishedDate"):\n${newsArticles
            .map(
              (a, i) =>
                `${i + 1}. Title: ${a.title}\n   Source: ${a.sourceName}\n   Date: ${
                  a.publishedDate || 'Recent'
                }\n   Direct Article URL: ${a.articleUrl}\n   Excerpt: ${a.snippet}`
            )
            .join('\n')}`
        : '';

    const singlePassJsonPrompt = `Today's date is ${todayStr}. Research the musical artist "${artistName}"${
      genreHint && genreHint !== 'All Genres' ? ` (genre context: ${genreHint})` : ''
    } and return ONLY a single valid JSON object (no surrounding markdown prose) with the exact structure below:

{
  "artistName": "Canonical Name",
  "ageOrActiveYears": "e.g. Age 36 or Active 1995-Present",
  "genre": "Primary Genre",
  "origin": "City, Country",
  "summary": "2-3 sentence concise background summary",
  "biography": "2-3 well-written paragraphs separated by \\n\\n",
  "latestNews": [
    {
      "paragraphs": ["Medium-sized Paragraph 1 (4-6 sentences, detailed journalistic summary, NO heading)", "Optional Medium-sized Paragraph 2 (4-5 sentences expanding on context/reaction)"],
      "sourceName": "Credible Publication Name (e.g. Rolling Stone, Pitchfork, Billboard, NME, NPR, BBC)",
      "sourceUrl": "https://... (MUST be the direct full URL to the specific article, NEVER a root homepage URL)",
      "publishedDate": "Month Year or YYYY-MM-DD"
    }
  ],
  "topTracks": [
    { "title": "Track Name", "album": "Album Name", "duration": "3:45" }
  ],
  "hasTourDates": true,
  "noTourDatesReason": "Only populated if hasTourDates is false",
  "tourDates": [
    { "date": "Nov 28, 2026", "venue": "Venue Name", "city": "City, Country", "status": "Upcoming" }
  ],
  "albumReleases": [
    { "title": "Album or EP Title", "year": "2025", "releaseType": "Album", "description": "One concise sentence describing the release." }
  ],
  "socialMedia": [
    { "platform": "Instagram", "handle": "@handle", "url": "https://..." }
  ],
  "hasPersonalProjects": true,
  "noPersonalProjectsReason": "Only populated if hasPersonalProjects is false",
  "personalProjects": [
    { "title": "Project Title", "category": "Acting / Film / Fashion / Book / Philanthropy", "year": "2024", "description": "Brief description." }
  ],
  "customSections": []
}

STRICT RULES:
- Use straightforward, concrete titles and descriptions (no abstract metaphors).
- "latestNews": include 2 to 3 recent stories from credible journalism outlets. Each story must have a minimum of 1 medium-sized paragraph (around 80-120 words, 4-6 sentences) and a maximum of 2 medium-sized paragraphs, written like a cohesive news article with NO headings inside or before paragraphs. Every "sourceUrl" MUST be a direct link to the specific article (never a homepage like https://www.billboard.com).
- "topTracks": include exactly 5 signature/top tracks.
- "tourDates": if the artist has NEVER toured or has no recorded tour dates, set "hasTourDates": false, "tourDates": [], and explain truthfully in "noTourDatesReason". Otherwise include up to 6 upcoming or recent dates with status "Upcoming" or "Recent".
- "albumReleases": include up to 4 of the artist's most recent studio albums AND up to 4 of their most popular EPs (if the artist has released EPs, you MUST include their most popular EPs too; up to 8 releases total). Set "releaseType" to "Album" or "EP" and write a single-sentence description for each.
- "personalProjects": set "hasPersonalProjects": true ONLY if the artist genuinely has notable non-music projects (acting, film, books, fashion, etc.). Otherwise false and [].
${
  customInstructions
    ? `- Incorporate this user instruction across the page and add any requested extra section into "customSections" ({ "title": "...", "content": "..." }): ${customInstructions}`
    : ''
}${catalogContextBlock}${newsContextBlock}`;

    const extractGroundedSources = (
      chunks: Array<{ web?: { uri?: string; title?: string } }> | undefined
    ): GroundedSource[] => {
      const out: GroundedSource[] = [];
      for (const chunk of chunks ?? []) {
        const uri = chunk.web?.uri;
        const title = chunk.web?.title;
        if (uri && uri.startsWith('http')) {
          out.push({ title: title || uri, url: uri });
        }
      }
      return out;
    };

    const attempts: Array<{
      label: string;
      timeoutMs: number;
      run: () => Promise<{ parsed: ParsedDossierPayload; groundedSources: GroundedSource[] }>;
    }> = [
      {
        label: 'gemini-4-hydrogen (grounded)',
        timeoutMs: 28000,
        run: async () => {
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: singlePassJsonPrompt,
            config: {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          const parsed = extractJsonObject(response.text ?? '{}');
          const groundedSources = extractGroundedSources(
            response.candidates?.[0]?.groundingMetadata?.groundingChunks
          );
          return { parsed, groundedSources };
        },
      },
      {
        label: 'gemini-4-hydrogen (schema)',
        timeoutMs: 24000,
        run: async () => {
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: singlePassJsonPrompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: DOSSIER_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          const parsed = extractJsonObject(response.text ?? '{}');
          return { parsed, groundedSources: [] };
        },
      },
      {
        label: 'gemini-3.1-flash-lite (schema)',
        timeoutMs: 24000,
        run: async () => {
          const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: singlePassJsonPrompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: DOSSIER_SCHEMA,
            },
          });
          const parsed = extractJsonObject(response.text ?? '{}');
          return { parsed, groundedSources: [] };
        },
      },
      {
        label: 'gemini-3.1-flash-lite (retry)',
        timeoutMs: 24000,
        run: async () => {
          const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: singlePassJsonPrompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: DOSSIER_SCHEMA,
            },
          });
          const parsed = extractJsonObject(response.text ?? '{}');
          return { parsed, groundedSources: [] };
        },
      },
    ];

    let lastError: unknown;
    for (let i = 0; i < attempts.length; i++) {
      const attempt = attempts[i];
      try {
        const result = await withTimeout(attempt.run(), attempt.timeoutMs, attempt.label);
        dossierCache.set(cacheKey, {
          parsed: result.parsed,
          groundedSources: result.groundedSources,
          expiresAt: Date.now() + 10 * 60 * 1000,
        });
        return result;
      } catch (err) {
        lastError = err;
        if (!isRetryableError(err) || i === attempts.length - 1) {
          throw formatGeminiError(err);
        }
        await sleep(backoffDelay(i));
      }
    }

    throw formatGeminiError(lastError);
  })();

  inFlightDossiers.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightDossiers.delete(cacheKey);
  }
}

async function resolveDirectArticleUrl(rawUrl: string): Promise<string> {
  if (!rawUrl || !rawUrl.startsWith('http')) return rawUrl;
  // Resolve Google Vertex grounding redirect URLs to the direct publisher article URL
  if (!rawUrl.includes('vertexaisearch.cloud.google.com/grounding-api-redirect')) {
    return rawUrl;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const headResp = await fetch(rawUrl, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
    });
    if (headResp.url && !headResp.url.includes('vertexaisearch.cloud.google.com')) {
      return headResp.url;
    }
  } catch {
    // Fallback to GET aborted right after headers arrive
    try {
      const getResp = await fetch(rawUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
      });
      const finalUrl = getResp.url;
      controller.abort();
      if (finalUrl && !finalUrl.includes('vertexaisearch.cloud.google.com')) {
        return finalUrl;
      }
    } catch {
      // Keep original redirect URL if resolution fails
    }
  } finally {
    clearTimeout(timer);
  }
  return rawUrl;
}

export async function generateArtistDossier(
  artistName: string,
  genreHint: string | undefined,
  preferences: SearchPreferences,
  customInstructions?: string
): Promise<ArtistPageData> {
  const ai = getClient();

  const [mediaBundle, newsArticles] = await Promise.all([
    fetchArtistMedia(artistName),
    fetchArtistNewsArticles(artistName, genreHint),
  ]);

  const geminiResult = await fetchParsedDossierFromGemini(
    ai,
    artistName,
    genreHint,
    customInstructions,
    newsArticles,
    mediaBundle.albums
  );

  const { parsed, groundedSources } = geminiResult;
  const canonicalName = parsed.artistName || artistName;

  // Match Album & EP Releases with real cover art first so tracks can also borrow matching covers if needed
  const cleanReleaseTitle = (t: string) =>
    t
      .toLowerCase()
      .replace(/\s*\(.*?\)\s*/g, '')
      .replace(/\s*-\s*ep$/i, '')
      .trim();

  const albumsRaw = (parsed.albumReleases ?? []).slice(0, 8);
  const enrichedAlbums = await Promise.all(
    albumsRaw.map(async (album) => {
      const normalizedTitle = cleanReleaseTitle(album.title);
      const matched = mediaBundle.albums.find((m) => {
        const cleanMedia = cleanReleaseTitle(m.title);
        return (
          cleanMedia.includes(normalizedTitle) || normalizedTitle.includes(cleanMedia)
        );
      });
      const isEp =
        album.releaseType?.trim().toUpperCase() === 'EP' ||
        matched?.releaseType === 'EP' ||
        /\bep\b/i.test(album.title);
      const releaseType: 'Album' | 'EP' = isEp ? 'EP' : 'Album';
      let coverUrl = matched?.coverUrl;
      if (!coverUrl) {
        coverUrl = await fetchSpecificAlbumCover(
          canonicalName,
          isEp && !/\bep\b/i.test(album.title) ? `${album.title} EP` : album.title
        );
      }
      return {
        title: album.title,
        year: album.year,
        releaseType,
        coverUrl,
        description: album.description,
      };
    })
  );

  // Match Top 5 Tracks with real 30-second previews, album covers & Apple Music links
  const topTracksRaw = (parsed.topTracks ?? []).slice(0, 5);
  const enrichedTracks = await Promise.all(
    topTracksRaw.map(async (track) => {
      const normalizedTitle = track.title.toLowerCase().trim();
      let matched = mediaBundle.tracks.find(
        (m) =>
          m.title.toLowerCase().includes(normalizedTitle) ||
          normalizedTitle.includes(m.title.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim())
      );

      if (!matched || !matched.previewUrl || !matched.albumCoverUrl) {
        const direct = await fetchSpecificTrackPreview(canonicalName, track.title);
        if (direct.previewUrl || direct.appleMusicUrl || direct.albumCoverUrl) {
          matched = {
            title: track.title,
            album: matched?.album || direct.album,
            albumCoverUrl: matched?.albumCoverUrl || direct.albumCoverUrl,
            duration: matched?.duration || direct.duration,
            previewUrl: matched?.previewUrl || direct.previewUrl,
            appleMusicUrl: matched?.appleMusicUrl || direct.appleMusicUrl,
          };
        }
      }

      const albumName = track.album || matched?.album;
      let albumCoverUrl = matched?.albumCoverUrl;
      if (!albumCoverUrl && albumName) {
        const normAlbum = albumName.toLowerCase().trim();
        const fromEnriched = enrichedAlbums.find(
          (a) =>
            a.title.toLowerCase().includes(normAlbum) ||
            normAlbum.includes(a.title.toLowerCase())
        );
        const fromBundle = mediaBundle.albums.find(
          (a) =>
            a.title.toLowerCase().includes(normAlbum) ||
            normAlbum.includes(a.title.toLowerCase())
        );
        albumCoverUrl =
          fromEnriched?.coverUrl ||
          fromBundle?.coverUrl ||
          (await fetchSpecificAlbumCover(canonicalName, albumName));
      }

      const urls = buildStreamingUrls(canonicalName, track.title, matched?.appleMusicUrl);
      return {
        title: track.title,
        album: albumName,
        albumCoverUrl,
        duration: track.duration || matched?.duration,
        previewUrl: matched?.previewUrl,
        ...urls,
      };
    })
  );

  // Resolve grounding redirect URLs and ensure every news story points to a direct article URL (never a homepage)
  const resolvedGrounded = await Promise.all(
    groundedSources.map(async (g) => ({
      title: g.title,
      url: await resolveDirectArticleUrl(g.url),
    }))
  );
  const directGrounded = resolvedGrounded.filter((g) => !isHomepageUrl(g.url));

  const rawStories = (parsed.latestNews ?? [])
    .filter((n) => Array.isArray(n.paragraphs) && n.paragraphs.length > 0)
    .slice(0, 3);

  const usedArticleUrls = new Set<string>();
  const latestNews = await Promise.all(
    rawStories.map(async (story, idx) => {
      let url = await resolveDirectArticleUrl(story.sourceUrl || '');
      let sourceName = story.sourceName;
      let publishedDate = story.publishedDate;

      const isDirectArticle = Boolean(url && url.startsWith('http') && !isHomepageUrl(url));

      if (!isDirectArticle) {
        const sourceLower = (sourceName || '').toLowerCase();
        const storyTextLower = story.paragraphs.join(' ').toLowerCase();

        // 1. Try matching one of our verified newsArticles by source name or keyword overlap
        const matchedArticle =
          newsArticles.find(
            (a) =>
              !usedArticleUrls.has(a.articleUrl) &&
              sourceLower &&
              (a.sourceName.toLowerCase().includes(sourceLower) ||
                sourceLower.includes(a.sourceName.toLowerCase()) ||
                a.articleUrl.toLowerCase().includes(sourceLower.replace(/\s+/g, '')))
          ) ||
          newsArticles.find((a) => {
            if (usedArticleUrls.has(a.articleUrl)) return false;
            const titleWords = a.title
              .toLowerCase()
              .split(/[^a-z0-9]+/)
              .filter((w) => w.length >= 5);
            return titleWords.some((w) => storyTextLower.includes(w));
          }) ||
          newsArticles.find((a) => !usedArticleUrls.has(a.articleUrl)) ||
          newsArticles[idx];

        if (matchedArticle) {
          url = matchedArticle.articleUrl;
          sourceName = matchedArticle.sourceName;
          publishedDate = matchedArticle.publishedDate || publishedDate;
        } else {
          // 2. Fallback to a non-homepage resolved grounded source
          const groundedMatch =
            directGrounded.find(
              (g) =>
                !usedArticleUrls.has(g.url) &&
                sourceLower &&
                (g.title.toLowerCase().includes(sourceLower) ||
                  g.url.toLowerCase().includes(sourceLower.replace(/\s+/g, '')))
            ) ||
            directGrounded.find((g) => !usedArticleUrls.has(g.url)) ||
            directGrounded[idx];

          if (groundedMatch) {
            url = groundedMatch.url;
          }
        }
      }

      if (url) {
        usedArticleUrls.add(url);
      }

      return {
        paragraphs: story.paragraphs.slice(0, 2),
        sourceName: sourceName || 'Source Article',
        sourceUrl: url,
        publishedDate,
      };
    })
  );
  const filteredLatestNews = latestNews.filter(
    (item) => item.sourceUrl && item.sourceUrl.startsWith('http') && !isHomepageUrl(item.sourceUrl)
  );

  // Evaluate missing information for requested preferences
  const missingInfo: MissingPreference[] = [];

  if (preferences.latestNews && filteredLatestNews.length === 0) {
    missingInfo.push({
      key: 'latestNews',
      label: 'Latest News',
      reason: `No recent news articles from credible music outlets were found for ${canonicalName}.`,
    });
  }

  if (preferences.tourDates && (!parsed.hasTourDates || (parsed.tourDates ?? []).length === 0)) {
    missingInfo.push({
      key: 'tourDates',
      label: 'Latest Tour Dates',
      reason:
        parsed.noTourDatesReason ||
        `${canonicalName} does not have any upcoming or recorded tour dates.`,
    });
  }

  if (
    preferences.personalProjects &&
    (!parsed.hasPersonalProjects || (parsed.personalProjects ?? []).length === 0)
  ) {
    missingInfo.push({
      key: 'personalProjects',
      label: 'Personal Projects',
      reason:
        parsed.noPersonalProjectsReason ||
        `${canonicalName} has no documented personal projects outside of music.`,
    });
  }

  if (preferences.albumReleases && enrichedAlbums.length === 0) {
    missingInfo.push({
      key: 'albumReleases',
      label: 'Album Releases',
      reason: `No studio album or EP releases were found for ${canonicalName} (they may primarily release singles).`,
    });
  }

  if (preferences.socialMedia && (parsed.socialMedia ?? []).length === 0) {
    missingInfo.push({
      key: 'socialMedia',
      label: 'Social Media Links',
      reason: `No verified official social media accounts were found for ${canonicalName}.`,
    });
  }

  const normalizedTourDates = (parsed.tourDates ?? []).map((t) => ({
    date: t.date,
    venue: t.venue,
    city: t.city,
    status: (t.status?.toLowerCase() === 'upcoming' ? 'Upcoming' : 'Recent') as
      | 'Upcoming'
      | 'Recent',
  }));

  return {
    id: `${canonicalName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    artistName: canonicalName,
    ageOrActiveYears: parsed.ageOrActiveYears || 'Contemporary Artist',
    genre: parsed.genre || genreHint || 'Music',
    origin: parsed.origin || 'International',
    pictureUrl: mediaBundle.pictureUrl,
    summary: parsed.summary || '',
    biography: parsed.biography || '',
    latestNews: filteredLatestNews,
    topTracks: enrichedTracks,
    tourDates: normalizedTourDates,
    albumReleases: enrichedAlbums,
    socialMedia: (parsed.socialMedia ?? []).filter((s) => s.url?.startsWith('http')),
    personalProjects: parsed.hasPersonalProjects ? parsed.personalProjects ?? [] : [],
    missingInfo,
    appliedFilters: { ...preferences },
    customInstructions,
    customSections: parsed.customSections ?? [],
  };
}

const generateArtistTool: FunctionDeclaration = {
  name: 'generate_artist_page',
  description:
    'Generate and open a new MusicProbe artist page for a specific musician or band.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      artistName: {
        type: Type.STRING,
        description: 'The exact name of the musician or band to generate a page for.',
      },
      genre: {
        type: Type.STRING,
        description: 'Optional genre context if helpful.',
      },
    },
    required: ['artistName'],
  },
};

const regenerateCurrentTool: FunctionDeclaration = {
  name: 'regenerate_current_page',
  description:
    'Modify preferences or add/remove content on the currently displayed artist page and regenerate it.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      pictures: { type: Type.BOOLEAN },
      biography: { type: Type.BOOLEAN },
      latestNews: { type: Type.BOOLEAN },
      topTracks: { type: Type.BOOLEAN },
      tourDates: { type: Type.BOOLEAN },
      albumReleases: { type: Type.BOOLEAN },
      socialMedia: { type: Type.BOOLEAN },
      personalProjects: { type: Type.BOOLEAN },
      customInstructions: {
        type: Type.STRING,
        description:
          'Any custom additions, removals, or editorial focus requested by the user (e.g., "add a section on their Grammy history" or "focus on their acoustic era").',
      },
    },
  },
};

const addCustomSectionTool: FunctionDeclaration = {
  name: 'add_custom_section',
  description:
    'Generate and append a new editorial section below the existing sections on the currently open artist page whenever the user wants to add new content (such as awards, a YouTube link to a specific song, collaborations, discography highlights, etc.).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      requestDescription: {
        type: Type.STRING,
        description:
          'Exact description of the content or links the user asked to add (e.g., "Major awards and Grammy wins" or "YouTube link to Espresso").',
      },
    },
    required: ['requestDescription'],
  },
};

async function verifyYoutubeVideoUrl(rawUrl: string): Promise<boolean> {
  if (!/^https?:\/\/(www\.|m\.)?(youtube\.com\/watch\?v=|youtu\.be\/)/i.test(rawUrl)) {
    return false;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      rawUrl
    )}&format=json`;
    const resp = await fetch(oembedUrl, { signal: controller.signal });
    return resp.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function generateCustomSectionForArtist(
  ai: GoogleGenAI,
  artistName: string,
  requestDescription: string
): Promise<CustomSection> {
  const prompt = `Create ONE new editorial section for the MusicProbe page of "${artistName}" fulfilling this user request: "${requestDescription}".

Return ONLY a single valid JSON object (no markdown fences) with this structure:
{
  "title": "Concise Straightforward Section Heading (e.g. Awards & Honors, Featured Song Video, Collaborations)",
  "content": "1 to 2 clear, well-written editorial paragraphs matching a music journalism feature.",
  "links": [
    { "label": "Link Title (e.g. Watch Espresso on YouTube)", "url": "https://...", "subtitle": "Optional source or channel note" }
  ]
}

Rules:
- If the user asks for a YouTube link to a specific song, music video, or performance, include the direct YouTube URL in "links" if known/verified, or omit unverified watch IDs and provide the song title in "label" and "subtitle".
- Do NOT invent fake URLs or fake statistics. Keep "links" as [] if no external links are needed.`;

  let parsed: Partial<CustomSection> = {};
  let groundedUrls: Array<{ title: string; url: string }> = [];

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      18000,
      'custom-section-grounded'
    );
    const trimmed = (response.text ?? '{}').trim();
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
    const first = candidate.indexOf('{');
    const last = candidate.lastIndexOf('}');
    parsed = JSON.parse(
      first !== -1 && last > first ? candidate.slice(first, last + 1) : candidate
    ) as Partial<CustomSection>;

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    for (const c of chunks) {
      if (c.web?.uri && c.web.uri.startsWith('http')) {
        const resolved = await resolveDirectArticleUrl(c.web.uri);
        groundedUrls.push({ title: c.web.title || resolved, url: resolved });
      }
    }
  } catch {
    const fallback = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              links: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    url: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                  },
                  required: ['label', 'url'],
                },
              },
            },
            required: ['title', 'content'],
          },
        },
      }),
      16000,
      'custom-section-fallback'
    );
    parsed = JSON.parse((fallback.text ?? '{}').trim()) as Partial<CustomSection>;
  }

  const rawLinks = Array.isArray(parsed.links) ? parsed.links : [];
  const wantsYoutube = /youtube|video|mv|watch/i.test(requestDescription);
  const verifiedLinks: CustomSectionLink[] = [];

  for (const link of rawLinks) {
    if (!link?.url || !link.url.startsWith('http')) continue;
    const isYt = /youtube\.com|youtu\.be/i.test(link.url);
    if (isYt) {
      const ok = await verifyYoutubeVideoUrl(link.url);
      if (ok) {
        verifiedLinks.push({
          label: link.label || `Watch on YouTube`,
          url: link.url,
          subtitle: link.subtitle,
        });
      }
    } else {
      verifiedLinks.push({
        label: link.label || 'Source Link',
        url: link.url,
        subtitle: link.subtitle,
      });
    }
  }

  if (wantsYoutube && !verifiedLinks.some((l) => /youtube\.com|youtu\.be/i.test(l.url))) {
    const groundedYt = groundedUrls.find((g) => /youtube\.com\/watch|youtu\.be\//i.test(g.url));
    if (groundedYt && (await verifyYoutubeVideoUrl(groundedYt.url))) {
      verifiedLinks.unshift({
        label: groundedYt.title || `${artistName} on YouTube`,
        url: groundedYt.url,
        subtitle: 'YouTube Video',
      });
    } else {
      const cleanedQuery = requestDescription
        .replace(/add\s+(a\s+)?(new\s+)?(section\s+)?(with\s+|for\s+|about\s+)?/gi, '')
        .replace(/youtube\s*link\s*(to|for)?/gi, '')
        .trim();
      const searchTerm = cleanedQuery ? `${artistName} ${cleanedQuery}` : artistName;
      verifiedLinks.unshift({
        label: `Watch ${cleanedQuery || artistName} on YouTube`,
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}`,
        subtitle: 'YouTube Search',
      });
    }
  }

  return {
    title: parsed.title?.trim() || 'Additional Notes',
    content: parsed.content?.trim() || `Highlights for ${artistName}: ${requestDescription}.`,
    links: verifiedLinks.length > 0 ? verifiedLinks : undefined,
  };
}

export async function runMusicChat(
  messages: ChatMessage[],
  currentArtistPage: ArtistPageData | null,
  currentPreferences: SearchPreferences
): Promise<{ reply: string; action?: ChatAction }> {
  const ai = getClient();

  const pageContext = currentArtistPage
    ? `Currently open artist page: "${currentArtistPage.artistName}" (${currentArtistPage.genre}, ${currentArtistPage.ageOrActiveYears}).
Applied filters: ${JSON.stringify(currentArtistPage.appliedFilters)}
Summary: ${currentArtistPage.summary}
Missing requested info on current page: ${
        currentArtistPage.missingInfo.length > 0
          ? currentArtistPage.missingInfo.map((m) => `${m.label}: ${m.reason}`).join('; ')
          : 'None'
      }
Top tracks shown: ${currentArtistPage.topTracks.map((t) => t.title).join(', ')}
Albums shown: ${currentArtistPage.albumReleases.map((a) => `${a.title} (${a.year})`).join(', ')}`
    : `No artist page is currently open; the user is on the Explore page. Current search preferences: ${JSON.stringify(
        currentPreferences
      )}`;

  const systemInstruction = `You are the friendly, knowledgeable music editor behind MusicProbe.
Speak in a warm, natural, human-like conversational tone—like a passionate music journalist chatting with a reader. Keep answers helpful, concise, and grounded in music history and current music culture.

Context:
${pageContext}

Capabilities:
- You can chat freely about music, genres, recommendations, albums, songwriting, and artists.
- You can answer questions about the currently generated artist page.
- If the user asks to look up, create, or open a page for a specific artist, call "generate_artist_page".
- If an artist page is currently open and the user asks to ADD new content or a new section to the page (such as awards, a YouTube link to a specific song, collaborations, etc.), call "add_custom_section" so a matching new section is generated right below the original page without removing existing sections.
- If an artist page is currently open and the user asks to toggle built-in filter sections (for example: "remove tour dates", "include personal projects") or regenerate the whole page, call "regenerate_current_page" with the updated filter booleans and/or customInstructions.
- If requested information doesn't exist for the artist, kindly explain that it doesn't exist and offer them other sections or details they might want to include before regenerating.`;

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const m of messages) {
    const text = m.content.trim();
    if (!text) continue;
    const role: 'user' | 'model' = m.role === 'user' ? 'user' : 'model';
    if (contents.length === 0 && role === 'model') continue;
    const last = contents[contents.length - 1];
    if (last && last.role === role) {
      last.parts[0].text = `${last.parts[0].text}\n\n${text}`;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  const tools = currentArtistPage
    ? [generateArtistTool, addCustomSectionTool, regenerateCurrentTool]
    : [generateArtistTool, regenerateCurrentTool];

  const callChatModel = (model: string) =>
    ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: tools }],
        ...(model === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      },
    });

  const chatModels = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let response;
  let lastChatErr: unknown;
  for (let i = 0; i < chatModels.length; i++) {
    const model = chatModels[i];
    try {
      response = await withTimeout(callChatModel(model), 20000, model);
      break;
    } catch (err) {
      lastChatErr = err;
      if (!isRetryableError(err) || i === chatModels.length - 1) {
        throw formatGeminiError(err);
      }
      await sleep(backoffDelay(i));
    }
  }
  if (!response) {
    throw formatGeminiError(lastChatErr);
  }

  const functionCall = response.functionCalls?.[0];
  let action: ChatAction | undefined;
  let reply = response.text?.trim() || '';

  if (functionCall) {
    const args = (functionCall.args ?? {}) as Record<string, unknown>;
    if (functionCall.name === 'generate_artist_page' && typeof args.artistName === 'string') {
      action = {
        type: 'generate_artist',
        artistName: args.artistName,
        genre: typeof args.genre === 'string' ? args.genre : undefined,
      };
      if (!reply) {
        reply = `Sure thing! Let me put together a fresh MusicProbe edition for ${args.artistName} right now.`;
      }
    } else if (
      functionCall.name === 'add_custom_section' &&
      currentArtistPage &&
      typeof args.requestDescription === 'string'
    ) {
      const customSection = await generateCustomSectionForArtist(
        ai,
        currentArtistPage.artistName,
        args.requestDescription
      );
      action = {
        type: 'add_custom_section',
        customSection,
      };
      if (!reply) {
        reply = `Done! I've added a "${customSection.title}" section below the page for ${currentArtistPage.artistName}.`;
      }
    } else if (functionCall.name === 'regenerate_current_page') {
      const filterKeys: FilterKey[] = [
        'pictures',
        'biography',
        'latestNews',
        'topTracks',
        'tourDates',
        'albumReleases',
        'socialMedia',
        'personalProjects',
      ];
      const preferencesUpdate: Partial<SearchPreferences> = {};
      for (const key of filterKeys) {
        if (typeof args[key] === 'boolean') {
          preferencesUpdate[key] = args[key] as boolean;
        }
      }
      action = {
        type: 'regenerate_current',
        preferencesUpdate,
        customInstructions:
          typeof args.customInstructions === 'string' ? args.customInstructions : undefined,
      };
      if (!reply) {
        reply = `Got it! I'm updating the preferences and regenerating ${
          currentArtistPage?.artistName || 'the page'
        } for you now.`;
      }
    }
  }

  if (!reply) {
    reply =
      "I'd love to talk music with you—feel free to ask about any artist, genre, or tell me how you'd like to customize the page!";
  }

  return { reply, action };
}

export async function summarizeNewsForSinglePagePdf(
  artistName: string,
  stories: NewsStory[],
  maxWordsPerStory: number
): Promise<NewsStory[]> {
  if (!Array.isArray(stories) || stories.length === 0) return [];
  const safeMaxWords = Math.max(25, Math.min(140, Math.floor(maxWordsPerStory)));
  const ai = getClient();

  const prompt = `Summarize each of the following ${stories.length} news stories about "${artistName}" so the printed A4 dossier fits on a single page.
For EACH story, write ONE cohesive, well-written journalistic paragraph of at most ${safeMaxWords} words capturing the essential facts. Do not invent facts or add headings.

Stories:
${stories
  .map(
    (s, i) =>
      `Story ${i + 1} (${s.sourceName}):\n${s.paragraphs.join('\n\n')}`
  )
  .join('\n\n---\n\n')}

Return ONLY a JSON object: { "summaries": ["summary for story 1", ...] } with exactly ${stories.length} items in the exact same order.`;

  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summaries: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['summaries'],
            },
            ...(model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        }),
        14000,
        `summarize-news-${model}`
      );
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        summaries?: string[];
      };
      const summaries = Array.isArray(parsed.summaries) ? parsed.summaries : [];
      if (summaries.length === stories.length) {
        return stories.map((story, idx) => ({
          ...story,
          paragraphs: [summaries[idx].trim() || story.paragraphs[0]],
        }));
      }
    } catch (err) {
      if (i === models.length - 1 || !isRetryableError(err)) {
        break;
      }
      await sleep(500);
    }
  }

  return stories;
}

