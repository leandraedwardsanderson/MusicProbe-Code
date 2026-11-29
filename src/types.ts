export type FilterKey =
  | 'pictures'
  | 'topTracks'
  | 'biography'
  | 'latestNews'
  | 'tourDates'
  | 'albumReleases'
  | 'socialMedia'
  | 'personalProjects';

export type SearchPreferences = Record<FilterKey, boolean>;

export type ThemeMode = 'orange' | 'blue' | 'light' | 'dark' | 'simple';

export type StreamingPlatform = 'Spotify' | 'Apple Music' | 'YouTube Music';

export interface FilterDefinition {
  key: FilterKey;
  label: string;
  description: string;
  isEssential: boolean;
}

export const FILTER_DEFINITIONS: FilterDefinition[] = [
  {
    key: 'pictures',
    label: 'Pictures',
    description: 'Artist portrait and archival visual photography',
    isEssential: true,
  },
  {
    key: 'biography',
    label: 'Artist Biography',
    description: 'Background summary, origin, and career overview',
    isEssential: true,
  },
  {
    key: 'latestNews',
    label: 'Latest News',
    description: 'Recent headlines summarized from credible publications',
    isEssential: true,
  },
  {
    key: 'topTracks',
    label: 'Top Tracks',
    description: 'Five signature songs with 30-second previews and streaming links',
    isEssential: true,
  },
  {
    key: 'tourDates',
    label: 'Latest Tour Dates',
    description: 'Upcoming concerts and most recent tour stops',
    isEssential: false,
  },
  {
    key: 'albumReleases',
    label: 'Album Releases',
    description: 'Recent studio albums with cover art and brief descriptions',
    isEssential: false,
  },
  {
    key: 'socialMedia',
    label: 'Social Media Links',
    description: 'Official verified profiles and artist channels',
    isEssential: false,
  },
  {
    key: 'personalProjects',
    label: 'Personal Projects',
    description: 'Film, acting, fashion, literature, or philanthropy if applicable',
    isEssential: false,
  },
];

export const ESSENTIAL_PREFERENCES: SearchPreferences = {
  pictures: true,
  topTracks: true,
  biography: true,
  latestNews: true,
  tourDates: false,
  albumReleases: false,
  socialMedia: false,
  personalProjects: false,
};

export const ALL_PREFERENCES: SearchPreferences = {
  pictures: true,
  topTracks: true,
  biography: true,
  latestNews: true,
  tourDates: true,
  albumReleases: true,
  socialMedia: true,
  personalProjects: true,
};

export const GENRES: string[] = [
  'All Genres',
  'Pop',
  'Rap',
  'Rock',
  'R&B',
  'Indie',
  'Electronic',
  'Jazz',
  'Country',
  'Latin',
  'Classical',
];

export interface ArtistSuggestion {
  name: string;
  genre: string;
  country?: string;
}

export interface NewsStory {
  paragraphs: string[];
  sourceName: string;
  sourceUrl: string;
  publishedDate?: string;
}

export interface TopTrack {
  title: string;
  album?: string;
  albumCoverUrl?: string;
  duration?: string;
  previewUrl?: string;
  spotifyUrl: string;
  appleMusicUrl: string;
  youtubeMusicUrl: string;
}

export interface TourDate {
  date: string;
  venue: string;
  city: string;
  status: 'Upcoming' | 'Recent';
}

export interface AlbumRelease {
  title: string;
  year: string;
  releaseType?: 'Album' | 'EP';
  coverUrl?: string;
  description: string;
}

export interface SocialLink {
  platform: string;
  handle?: string;
  url: string;
}

export interface PersonalProject {
  title: string;
  category: string;
  year?: string;
  description: string;
}

export interface MissingPreference {
  key: FilterKey;
  label: string;
  reason: string;
}

export interface CustomSectionLink {
  label: string;
  url: string;
  subtitle?: string;
}

export interface CustomSection {
  title: string;
  content: string;
  links?: CustomSectionLink[];
}

export interface ArtistPageData {
  id: string;
  generatedAt: string;
  artistName: string;
  ageOrActiveYears: string;
  genre: string;
  origin: string;
  pictureUrl?: string;
  summary: string;
  biography: string;
  latestNews: NewsStory[];
  topTracks: TopTrack[];
  tourDates: TourDate[];
  albumReleases: AlbumRelease[];
  socialMedia: SocialLink[];
  personalProjects: PersonalProject[];
  missingInfo: MissingPreference[];
  appliedFilters: SearchPreferences;
  customInstructions?: string;
  customSections?: CustomSection[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ChatAction {
  type: 'generate_artist' | 'regenerate_current' | 'add_custom_section';
  artistName?: string;
  genre?: string;
  preferencesUpdate?: Partial<SearchPreferences>;
  customInstructions?: string;
  customSection?: CustomSection;
}
