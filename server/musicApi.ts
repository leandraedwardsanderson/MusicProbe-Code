import type { ArtistSuggestion } from '../src/types.ts';

const CURATED_ARTISTS: ArtistSuggestion[] = [
  // Pop
  { name: 'Taylor Swift', genre: 'Pop', country: 'United States' },
  { name: 'Billie Eilish', genre: 'Pop', country: 'United States' },
  { name: 'Sabrina Carpenter', genre: 'Pop', country: 'United States' },
  { name: 'Chappell Roan', genre: 'Pop', country: 'United States' },
  { name: 'Olivia Rodrigo', genre: 'Pop', country: 'United States' },
  { name: 'Dua Lipa', genre: 'Pop', country: 'United Kingdom' },
  { name: 'Ariana Grande', genre: 'Pop', country: 'United States' },
  { name: 'Charli XCX', genre: 'Pop', country: 'United Kingdom' },
  { name: 'Harry Styles', genre: 'Pop', country: 'United Kingdom' },
  { name: 'Lady Gaga', genre: 'Pop', country: 'United States' },
  // Rap
  { name: 'Kendrick Lamar', genre: 'Rap', country: 'United States' },
  { name: 'Tyler, The Creator', genre: 'Rap', country: 'United States' },
  { name: 'Doechii', genre: 'Rap', country: 'United States' },
  { name: 'Drake', genre: 'Rap', country: 'Canada' },
  { name: 'J. Cole', genre: 'Rap', country: 'United States' },
  { name: 'Travis Scott', genre: 'Rap', country: 'United States' },
  { name: 'Megan Thee Stallion', genre: 'Rap', country: 'United States' },
  { name: 'Little Simz', genre: 'Rap', country: 'United Kingdom' },
  { name: 'Nicki Minaj', genre: 'Rap', country: 'Trinidad / United States' },
  { name: 'Playboi Carti', genre: 'Rap', country: 'United States' },
  // Rock
  { name: 'Radiohead', genre: 'Rock', country: 'United Kingdom' },
  { name: 'Arctic Monkeys', genre: 'Rock', country: 'United Kingdom' },
  { name: 'Paramore', genre: 'Rock', country: 'United States' },
  { name: 'Fontaines D.C.', genre: 'Rock', country: 'Ireland' },
  { name: 'Foo Fighters', genre: 'Rock', country: 'United States' },
  { name: 'Fleetwood Mac', genre: 'Rock', country: 'United Kingdom / United States' },
  { name: 'The Cure', genre: 'Rock', country: 'United Kingdom' },
  { name: 'Green Day', genre: 'Rock', country: 'United States' },
  // R&B
  { name: 'SZA', genre: 'R&B', country: 'United States' },
  { name: 'Frank Ocean', genre: 'R&B', country: 'United States' },
  { name: 'Beyoncé', genre: 'R&B', country: 'United States' },
  { name: 'The Weeknd', genre: 'R&B', country: 'Canada' },
  { name: 'Daniel Caesar', genre: 'R&B', country: 'Canada' },
  { name: 'Victoria Monét', genre: 'R&B', country: 'United States' },
  { name: 'FKA twigs', genre: 'R&B', country: 'United Kingdom' },
  { name: 'Steve Lacy', genre: 'R&B', country: 'United States' },
  // Indie
  { name: 'Phoebe Bridgers', genre: 'Indie', country: 'United States' },
  { name: 'Mitski', genre: 'Indie', country: 'United States' },
  { name: 'Clairo', genre: 'Indie', country: 'United States' },
  { name: 'Tame Impala', genre: 'Indie', country: 'Australia' },
  { name: 'Vampire Weekend', genre: 'Indie', country: 'United States' },
  { name: 'Lana Del Rey', genre: 'Indie', country: 'United States' },
  { name: 'boygenius', genre: 'Indie', country: 'United States' },
  { name: 'Bon Iver', genre: 'Indie', country: 'United States' },
  // Electronic
  { name: 'Fred again..', genre: 'Electronic', country: 'United Kingdom' },
  { name: 'Kaytranada', genre: 'Electronic', country: 'Canada' },
  { name: 'Daft Punk', genre: 'Electronic', country: 'France' },
  { name: 'Disclosure', genre: 'Electronic', country: 'United Kingdom' },
  { name: 'Jamie xx', genre: 'Electronic', country: 'United Kingdom' },
  { name: 'Aphex Twin', genre: 'Electronic', country: 'United Kingdom' },
  { name: 'Peggy Gou', genre: 'Electronic', country: 'South Korea' },
  // Jazz
  { name: 'Kamasi Washington', genre: 'Jazz', country: 'United States' },
  { name: 'Laufey', genre: 'Jazz', country: 'Iceland' },
  { name: 'Samara Joy', genre: 'Jazz', country: 'United States' },
  { name: 'Robert Glasper', genre: 'Jazz', country: 'United States' },
  { name: 'Miles Davis', genre: 'Jazz', country: 'United States' },
  { name: 'Esperanza Spalding', genre: 'Jazz', country: 'United States' },
  // Country
  { name: 'Zach Bryan', genre: 'Country', country: 'United States' },
  { name: 'Kacey Musgraves', genre: 'Country', country: 'United States' },
  { name: 'Morgan Wallen', genre: 'Country', country: 'United States' },
  { name: 'Chris Stapleton', genre: 'Country', country: 'United States' },
  { name: 'Dolly Parton', genre: 'Country', country: 'United States' },
  { name: 'Shaboozey', genre: 'Country', country: 'United States' },
  // Latin
  { name: 'Bad Bunny', genre: 'Latin', country: 'Puerto Rico' },
  { name: 'Karol G', genre: 'Latin', country: 'Colombia' },
  { name: 'Rosalía', genre: 'Latin', country: 'Spain' },
  { name: 'Peso Pluma', genre: 'Latin', country: 'Mexico' },
  { name: 'Rauw Alejandro', genre: 'Latin', country: 'Puerto Rico' },
  { name: 'Shakira', genre: 'Latin', country: 'Colombia' },
  // Classical
  { name: 'Max Richter', genre: 'Classical', country: 'Germany / United Kingdom' },
  { name: 'Yo-Yo Ma', genre: 'Classical', country: 'United States' },
  { name: 'Ludovico Einaudi', genre: 'Classical', country: 'Italy' },
  { name: 'Hilary Hahn', genre: 'Classical', country: 'United States' },
  { name: 'Yuja Wang', genre: 'Classical', country: 'China' },
];

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MusicProbe/1.0',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function searchArtistSuggestions(
  query: string,
  genre?: string
): Promise<ArtistSuggestion[]> {
  const cleanQuery = query.trim().toLowerCase();
  const normalizedGenre = genre && genre !== 'All Genres' ? genre.trim().toLowerCase() : '';

  const curatedMatches = CURATED_ARTISTS.filter((artist) => {
    const genreMatch = !normalizedGenre || artist.genre.toLowerCase() === normalizedGenre;
    const queryMatch =
      !cleanQuery ||
      artist.name.toLowerCase().includes(cleanQuery) ||
      artist.genre.toLowerCase().includes(cleanQuery);
    return genreMatch && queryMatch;
  });

  if (!cleanQuery) {
    return curatedMatches.slice(0, 10);
  }

  const resultsMap = new Map<string, ArtistSuggestion>();
  for (const item of curatedMatches) {
    resultsMap.set(item.name.toLowerCase(), item);
  }

  try {
    const searchTerm = normalizedGenre ? `${query.trim()} ${genre}` : query.trim();
    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(
      searchTerm
    )}&entity=musicArtist&limit=10`;
    const resp = await fetchWithTimeout(itunesUrl, 3500);
    if (resp.ok) {
      const data = (await resp.json()) as {
        results?: Array<{
          artistName?: string;
          primaryGenreName?: string;
        }>;
      };
      for (const item of data.results ?? []) {
        if (!item.artistName) continue;
        const key = item.artistName.toLowerCase();
        const itemGenre = item.primaryGenreName || genre || 'Music';
        if (
          normalizedGenre &&
          !itemGenre.toLowerCase().includes(normalizedGenre) &&
          !item.artistName.toLowerCase().includes(cleanQuery)
        ) {
          continue;
        }
        if (!resultsMap.has(key)) {
          resultsMap.set(key, {
            name: item.artistName,
            genre: itemGenre,
          });
        }
      }
    }
  } catch {
    // Fallback gracefully to curated matches
  }

  // Sort exact prefix matches first
  return Array.from(resultsMap.values())
    .sort((a, b) => {
      const aStarts = a.name.toLowerCase().startsWith(cleanQuery) ? 0 : 1;
      const bStarts = b.name.toLowerCase().startsWith(cleanQuery) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 10);
}

export interface FetchedTrackMedia {
  title: string;
  album?: string;
  albumCoverUrl?: string;
  duration?: string;
  previewUrl?: string;
  appleMusicUrl?: string;
}

export interface FetchedAlbumMedia {
  title: string;
  year: string;
  releaseType?: 'Album' | 'EP';
  coverUrl?: string;
}

export interface ArtistMediaBundle {
  pictureUrl?: string;
  tracks: FetchedTrackMedia[];
  albums: FetchedAlbumMedia[];
}

function formatDurationMs(ms?: number): string | undefined {
  if (!ms || ms <= 0) return undefined;
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

async function fetchWikipediaImage(artistName: string): Promise<string | undefined> {
  const candidates = [
    artistName,
    `${artistName} (musician)`,
    `${artistName} (band)`,
    `${artistName} (singer)`,
  ];

  for (const title of candidates) {
    try {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        title.replace(/\s+/g, '_')
      )}`;
      const resp = await fetchWithTimeout(url, 3000);
      if (!resp.ok) continue;
      const data = (await resp.json()) as {
        type?: string;
        description?: string;
        originalimage?: { source?: string };
        thumbnail?: { source?: string };
      };
      if (data.type === 'disambiguation') continue;
      const imageUrl = data.originalimage?.source || data.thumbnail?.source;
      if (imageUrl && imageUrl.startsWith('http')) {
        return imageUrl;
      }
    } catch {
      // Ignore single candidate failure
    }
  }
  return undefined;
}

async function fetchDeezerArtistAndAlbums(artistName: string): Promise<{
  pictureUrl?: string;
  albums: FetchedAlbumMedia[];
}> {
  try {
    const url = `https://api.deezer.com/search/artist?q=${encodeURIComponent(artistName)}&limit=3`;
    const resp = await fetchWithTimeout(url, 3000);
    if (!resp.ok) return { albums: [] };
    const data = (await resp.json()) as {
      data?: Array<{
        id?: number;
        name?: string;
        picture_xl?: string;
        picture_big?: string;
      }>;
    };
    const match =
      data.data?.find((d) => d.name?.toLowerCase() === artistName.toLowerCase()) ||
      data.data?.[0];
    const pictureUrl = match?.picture_xl || match?.picture_big;
    if (!match?.id) {
      return { pictureUrl, albums: [] };
    }

    const albumsResp = await fetchWithTimeout(
      `https://api.deezer.com/artist/${match.id}/albums?limit=50`,
      3500
    );
    if (!albumsResp.ok) {
      return { pictureUrl, albums: [] };
    }
    const albumsJson = (await albumsResp.json()) as {
      data?: Array<{
        title?: string;
        release_date?: string;
        record_type?: string;
        cover_xl?: string;
        cover_big?: string;
      }>;
    };

    const albums: FetchedAlbumMedia[] = (albumsJson.data ?? [])
      .filter((a) => a.title && a.record_type !== 'single')
      .map((a) => ({
        title: a.title!,
        year: a.release_date ? a.release_date.slice(0, 4) : '',
        releaseType: a.record_type === 'ep' ? ('EP' as const) : ('Album' as const),
        coverUrl: a.cover_xl || a.cover_big,
      }));

    return { pictureUrl, albums };
  } catch {
    return { albums: [] };
  }
}

async function fetchItunesTracks(artistName: string): Promise<FetchedTrackMedia[]> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      artistName
    )}&entity=song&limit=25`;
    const resp = await fetchWithTimeout(url, 4000);
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      results?: Array<{
        artistName?: string;
        trackName?: string;
        collectionName?: string;
        artworkUrl100?: string;
        trackTimeMillis?: number;
        previewUrl?: string;
        trackViewUrl?: string;
      }>;
    };
    const normalized = artistName.toLowerCase();
    return (data.results ?? [])
      .filter((r) => r.trackName && r.artistName?.toLowerCase().includes(normalized))
      .map((r) => ({
        title: r.trackName!,
        album: r.collectionName,
        albumCoverUrl: r.artworkUrl100
          ? r.artworkUrl100.replace('100x100bb', '300x300bb')
          : undefined,
        duration: formatDurationMs(r.trackTimeMillis),
        previewUrl: r.previewUrl,
        appleMusicUrl: r.trackViewUrl,
      }));
  } catch {
    return [];
  }
}

async function fetchDeezerTracks(artistName: string): Promise<FetchedTrackMedia[]> {
  try {
    const url = `https://api.deezer.com/search/track?q=artist:"${encodeURIComponent(
      artistName
    )}"&limit=15`;
    const resp = await fetchWithTimeout(url, 3500);
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      data?: Array<{
        title?: string;
        duration?: number;
        preview?: string;
        album?: { title?: string; cover_medium?: string; cover_big?: string };
        artist?: { name?: string };
      }>;
    };
    return (data.data ?? [])
      .filter((r) => r.title)
      .map((r) => ({
        title: r.title!,
        album: r.album?.title,
        albumCoverUrl: r.album?.cover_medium || r.album?.cover_big,
        duration: r.duration
          ? `${Math.floor(r.duration / 60)}:${(r.duration % 60).toString().padStart(2, '0')}`
          : undefined,
        previewUrl: r.preview || undefined,
      }));
  } catch {
    return [];
  }
}

async function fetchItunesAlbums(artistName: string): Promise<FetchedAlbumMedia[]> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      artistName
    )}&entity=album&limit=30`;
    const resp = await fetchWithTimeout(url, 4000);
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      results?: Array<{
        artistName?: string;
        collectionName?: string;
        releaseDate?: string;
        artworkUrl100?: string;
      }>;
    };
    const normalized = artistName.toLowerCase();
    return (data.results ?? [])
      .filter((r) => r.collectionName && r.artistName?.toLowerCase().includes(normalized))
      .map((r) => ({
        title: r.collectionName!,
        year: r.releaseDate ? r.releaseDate.slice(0, 4) : '',
        coverUrl: r.artworkUrl100
          ? r.artworkUrl100.replace('100x100bb', '600x600bb')
          : undefined,
      }));
  } catch {
    return [];
  }
}

export async function fetchArtistMedia(artistName: string): Promise<ArtistMediaBundle> {
  const [wikiImg, deezerArtist, itunesTracks, deezerTracks, itunesAlbums] = await Promise.all([
    fetchWikipediaImage(artistName),
    fetchDeezerArtistAndAlbums(artistName),
    fetchItunesTracks(artistName),
    fetchDeezerTracks(artistName),
    fetchItunesAlbums(artistName),
  ]);

  // Prefer Deezer artist photo or Wikipedia portrait
  const pictureUrl = deezerArtist.pictureUrl || wikiImg;

  // Merge tracks preferring iTunes (has Apple Music links + clean m4a 30s previews) and filling gaps from Deezer
  const trackMap = new Map<string, FetchedTrackMedia>();
  for (const t of itunesTracks) {
    const key = t.title.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
    if (!trackMap.has(key)) {
      trackMap.set(key, t);
    }
  }
  for (const t of deezerTracks) {
    const key = t.title.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
    const existing = trackMap.get(key);
    if (!existing) {
      trackMap.set(key, t);
    } else {
      if (!existing.previewUrl && t.previewUrl) {
        existing.previewUrl = t.previewUrl;
      }
      if (!existing.albumCoverUrl && t.albumCoverUrl) {
        existing.albumCoverUrl = t.albumCoverUrl;
      }
    }
  }

  // Merge Deezer albums/EPs with iTunes albums (preserving Deezer's explicit Album vs EP record_type)
  const albumMap = new Map<string, FetchedAlbumMedia>();
  for (const a of deezerArtist.albums) {
    const key = a.title.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
    if (!albumMap.has(key)) {
      albumMap.set(key, a);
    }
  }
  for (const a of itunesAlbums) {
    const key = a.title
      .toLowerCase()
      .replace(/\s*\(.*?\)\s*/g, '')
      .replace(/\s*-\s*ep$/i, '')
      .trim();
    if (!albumMap.has(key)) {
      albumMap.set(key, {
        ...a,
        releaseType: /\bep\b/i.test(a.title) ? 'EP' : 'Album',
      });
    } else {
      const existing = albumMap.get(key)!;
      if (!existing.coverUrl && a.coverUrl) {
        existing.coverUrl = a.coverUrl;
      }
    }
  }

  return {
    pictureUrl,
    tracks: Array.from(trackMap.values()),
    albums: Array.from(albumMap.values()),
  };
}

export async function fetchSpecificTrackPreview(
  artistName: string,
  trackTitle: string
): Promise<Partial<FetchedTrackMedia>> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      `${artistName} ${trackTitle}`
    )}&entity=song&limit=5`;
    const resp = await fetchWithTimeout(url, 3000);
    if (resp.ok) {
      const data = (await resp.json()) as {
        results?: Array<{
          artistName?: string;
          trackName?: string;
          collectionName?: string;
          artworkUrl100?: string;
          trackTimeMillis?: number;
          previewUrl?: string;
          trackViewUrl?: string;
        }>;
      };
      const match =
        data.results?.find(
          (r) =>
            r.artistName?.toLowerCase().includes(artistName.toLowerCase()) &&
            r.previewUrl
        ) || data.results?.[0];
      if (match) {
        return {
          previewUrl: match.previewUrl,
          appleMusicUrl: match.trackViewUrl,
          album: match.collectionName,
          albumCoverUrl: match.artworkUrl100
            ? match.artworkUrl100.replace('100x100bb', '300x300bb')
            : undefined,
          duration: formatDurationMs(match.trackTimeMillis),
        };
      }
    }
  } catch {
    // Ignore
  }
  return {};
}

export async function fetchSpecificAlbumCover(
  artistName: string,
  albumTitle: string
): Promise<string | undefined> {
  const cleanTitle = albumTitle.replace(/\s*-\s*EP$/i, '').trim();
  const queries =
    cleanTitle !== albumTitle
      ? [`${artistName} ${albumTitle}`, `${artistName} ${cleanTitle}`]
      : [`${artistName} ${albumTitle}`];

  for (const q of queries) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
        q
      )}&entity=album&limit=8`;
      const resp = await fetchWithTimeout(url, 3000);
      if (resp.ok) {
        const data = (await resp.json()) as {
          results?: Array<{
            artistName?: string;
            collectionName?: string;
            artworkUrl100?: string;
          }>;
        };
        const normArtist = artistName.toLowerCase();
        const normTitle = cleanTitle.toLowerCase();
        const match =
          data.results?.find(
            (r) =>
              r.artistName?.toLowerCase().includes(normArtist) &&
              r.collectionName?.toLowerCase().includes(normTitle)
          ) ||
          data.results?.find((r) => r.artistName?.toLowerCase().includes(normArtist)) ||
          data.results?.[0];
        if (match?.artworkUrl100) {
          return match.artworkUrl100.replace('100x100bb', '600x600bb');
        }
      }
    } catch {
      // Ignore
    }
  }
  return undefined;
}

export interface FetchedNewsArticle {
  title: string;
  snippet: string;
  sourceName: string;
  articleUrl: string;
  publishedDate?: string;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isHomepageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
    const path = parsed.pathname.toLowerCase().replace(/\/+$/, '');
    if (
      path === '' ||
      path === '/index.html' ||
      path === '/index.htm' ||
      path === '/home' ||
      path === '/music' ||
      path === '/news' ||
      path === '/entertainment' ||
      path === '/culture'
    ) {
      return !parsed.search || parsed.search.length <= 1;
    }
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 1 && segments[0].length < 14 && !parsed.search) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

const CREDIBLE_SOURCE_PRIORITY = [
  'billboard',
  'rolling stone',
  'pitchfork',
  'nme',
  'npr',
  'bbc',
  'the guardian',
  'guardian',
  'variety',
  'stereogum',
  'consequence',
  'complex',
  'spin',
  'hollywood reporter',
  'associated press',
  'ap news',
  'reuters',
  'new york times',
  'los angeles times',
  'usa today',
  'today',
  'people',
  'vulture',
  'uproxx',
  'brooklynvegan',
  'musicradar',
  'grammy',
];

async function queryBingNewsRss(query: string): Promise<FetchedNewsArticle[]> {
  try {
    const rssUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(
      query
    )}&format=rss`;
    const resp = await fetchWithTimeout(rssUrl, 4500);
    if (!resp.ok) return [];
    const xml = await resp.text();

    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    const articles: FetchedNewsArticle[] = [];
    const seenUrls = new Set<string>();

    for (const itemXml of itemMatches) {
      const titleMatch = itemXml.match(/<title>([\s\S]*?)<\/title>/);
      const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/);
      const descMatch = itemXml.match(/<description>([\s\S]*?)<\/description>/);
      const pubMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const srcMatch = itemXml.match(/<News:Source>([\s\S]*?)<\/News:Source>/i);

      const title = decodeXmlEntities(titleMatch?.[1] ?? '');
      const rawLink = decodeXmlEntities(linkMatch?.[1] ?? '');
      const snippet = decodeXmlEntities(descMatch?.[1] ?? '');
      const sourceName = decodeXmlEntities(srcMatch?.[1] ?? '');
      const pubRaw = decodeXmlEntities(pubMatch?.[1] ?? '');

      if (!title || !rawLink) continue;

      let directUrl = rawLink;
      try {
        const parsedLink = new URL(rawLink);
        const embedded = parsedLink.searchParams.get('url');
        if (embedded && embedded.startsWith('http')) {
          directUrl = embedded;
        }
      } catch {
        continue;
      }

      if (isHomepageUrl(directUrl) || seenUrls.has(directUrl)) continue;
      seenUrls.add(directUrl);

      let publishedDate: string | undefined;
      if (pubRaw) {
        const d = new Date(pubRaw);
        if (!Number.isNaN(d.getTime())) {
          publishedDate = d.toISOString().slice(0, 10);
        }
      }

      let resolvedSource = sourceName;
      if (!resolvedSource) {
        try {
          resolvedSource = new URL(directUrl).hostname.replace(/^www\./, '');
        } catch {
          resolvedSource = 'News Article';
        }
      }

      articles.push({
        title,
        snippet,
        sourceName: resolvedSource,
        articleUrl: directUrl,
        publishedDate,
      });
    }

    return articles;
  } catch {
    return [];
  }
}

export async function fetchArtistNewsArticles(
  artistName: string,
  genreHint?: string
): Promise<FetchedNewsArticle[]> {
  const query =
    genreHint && genreHint !== 'All Genres'
      ? `${artistName} ${genreHint} music`
      : `${artistName} music`;

  let results = await queryBingNewsRss(query);
  if (results.length < 3) {
    const fallbackResults = await queryBingNewsRss(artistName);
    const seen = new Set(results.map((r) => r.articleUrl));
    for (const r of fallbackResults) {
      if (!seen.has(r.articleUrl)) {
        results.push(r);
        seen.add(r.articleUrl);
      }
    }
  }

  // Sort credible music/news publications first while keeping recency
  const artistLower = artistName.toLowerCase();
  const scoreArticle = (a: FetchedNewsArticle) => {
    const src = a.sourceName.toLowerCase();
    const mentionsArtist =
      a.title.toLowerCase().includes(artistLower) ||
      a.snippet.toLowerCase().includes(artistLower);
    const credibleIdx = CREDIBLE_SOURCE_PRIORITY.findIndex((c) => src.includes(c));
    return (mentionsArtist ? 100 : 0) + (credibleIdx !== -1 ? 50 - credibleIdx : 0);
  };

  return results
    .sort((a, b) => scoreArticle(b) - scoreArticle(a))
    .slice(0, 6);
}

