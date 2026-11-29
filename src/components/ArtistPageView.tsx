import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Download,
  ExternalLink,
  Music2,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  FILTER_DEFINITIONS,
  type ArtistPageData,
  type ChatMessage,
  type SearchPreferences,
  type StreamingPlatform,
  type ThemeMode,
} from '../types';
import { audioPreviewManager, type PreviewPlaybackState } from '../utils/audioPreview';
import { downloadArtistA4Pdf } from '../utils/exportArtistPdf';
import { ChatBox } from './ChatBox';
import { FilterPreferences } from './FilterPreferences';
import { ThemePaletteSelector } from './ThemePaletteSelector';

interface ArtistPageViewProps {
  data: ArtistPageData;
  isSaved: boolean;
  onToggleSave: (page: ArtistPageData) => void;
  onBackToExplore: () => void;
  onRegenerate: (nextPreferences: SearchPreferences, customInstructions?: string) => Promise<void>;
  isRegenerating: boolean;
  regenerationError: string | null;
  chatMessages: ChatMessage[];
  onSendChatMessage: (text: string) => Promise<void>;
  isChatLoading: boolean;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
}

const STREAMING_PLATFORMS: StreamingPlatform[] = [
  'Spotify',
  'Apple Music',
  'YouTube Music',
];

function renderTextWithInlineLinks(text: string): React.ReactNode {
  const urlRegex = /(https?:\/\/[^\s)]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[var(--mp-accent)] hover:text-[var(--mp-text)] underline decoration-[var(--mp-border-strong)] underline-offset-4 break-all"
        >
          <span>{part}</span>
          <ExternalLink className="w-3 h-3 inline shrink-0" />
        </a>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const ArtistPageView: React.FC<ArtistPageViewProps> = ({
  data,
  isSaved,
  onToggleSave,
  onBackToExplore,
  onRegenerate,
  isRegenerating,
  regenerationError,
  chatMessages,
  onSendChatMessage,
  isChatLoading,
  theme,
  onChangeTheme,
}) => {
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [draftPreferences, setDraftPreferences] = useState<SearchPreferences>(
    data.appliedFilters
  );
  const [selectedPlatform, setSelectedPlatform] = useState<StreamingPlatform>('Spotify');
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [failedAlbumCovers, setFailedAlbumCovers] = useState<Record<string, boolean>>({});
  const [failedTrackCovers, setFailedTrackCovers] = useState<Record<string, boolean>>({});
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [playback, setPlayback] = useState<PreviewPlaybackState>(
    audioPreviewManager.getState()
  );

  useEffect(() => {
    setDraftPreferences(data.appliedFilters);
    setPortraitFailed(false);
    setFailedAlbumCovers({});
    setFailedTrackCovers({});
  }, [data]);

  useEffect(() => {
    return audioPreviewManager.subscribe(setPlayback);
  }, []);

  // Stop audio preview when leaving the artist page
  useEffect(() => {
    return () => {
      audioPreviewManager.stop();
    };
  }, [data.id]);

  const handleRegenerateClick = async () => {
    await onRegenerate(draftPreferences, data.customInstructions);
    setIsCustomizeOpen(false);
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await downloadArtistA4Pdf(data, theme);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const getTrackStreamingUrl = (track: ArtistPageData['topTracks'][number]) => {
    if (selectedPlatform === 'Spotify') return track.spotifyUrl;
    if (selectedPlatform === 'Apple Music') return track.appleMusicUrl;
    return track.youtubeMusicUrl;
  };

  const filters = data.appliedFilters;
  const biographyParagraphs = data.biography
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main className="max-w-6xl mx-auto px-6 pt-8 pb-24 space-y-10">
      {/* Top Action Bar with Customize & Regenerate */}
      <div className="border-b border-[var(--mp-border)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToExplore}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--mp-text)] hover:text-[var(--mp-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Explore</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsCustomizeOpen((prev) => !prev)}
              aria-expanded={isCustomizeOpen}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                isCustomizeOpen
                  ? 'bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border-[var(--mp-btn-border)]'
                  : 'bg-[var(--mp-tint)] text-[var(--mp-text)] border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint-hover)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--mp-border)] bg-[var(--mp-surface)] text-[var(--mp-text)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingPdf ? 'Preparing PDF...' : 'Download A4 PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(data)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                isSaved
                  ? 'bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border-[var(--mp-btn-border)]'
                  : 'bg-[var(--mp-surface)] text-[var(--mp-text)] border-[var(--mp-border)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save Page'}</span>
            </button>
          </div>
        </div>

        {/* Customize Drawer with Theme Color Palette, Filter Boxes & Regenerate Button */}
        {isCustomizeOpen && (
          <div className="mt-5 p-5 rounded-2xl bg-[var(--mp-surface)] border border-[var(--mp-border)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--mp-border)]">
              <div>
                <h3 className="font-heading text-lg font-semibold text-[var(--mp-text)]">
                  Theme Color
                </h3>
                <p className="text-xs text-[var(--mp-muted)] mt-0.5">
                  Choose a color palette for the website.
                </p>
              </div>
              <ThemePaletteSelector theme={theme} onChangeTheme={onChangeTheme} />
            </div>

            <FilterPreferences
              preferences={draftPreferences}
              onChange={setDraftPreferences}
              compact
            />

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--mp-border)]">
              <p className="text-xs text-[var(--mp-muted)]">
                Adjust any filters above and click Regenerate to rebuild this edition.
              </p>
              <button
                type="button"
                onClick={handleRegenerateClick}
                disabled={isRegenerating}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`}
                />
                <span>{isRegenerating ? 'Regenerating...' : 'Regenerate'}</span>
              </button>
            </div>
          </div>
        )}

        {regenerationError && (
          <div
            role="alert"
            className="mt-4 px-4 py-3 rounded-xl bg-[var(--mp-tint)] border border-[var(--mp-border-strong)] text-sm text-[var(--mp-text)]"
          >
            {regenerationError}
          </div>
        )}
      </div>

      {/* Missing Information Notice & Offer to Include Other Info */}
      {data.missingInfo.length > 0 && (
        <section
          aria-label="Missing information notice"
          className="p-5 rounded-2xl bg-[var(--mp-tint)] border border-[var(--mp-border-strong)] space-y-4"
        >
          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-semibold text-[var(--mp-text)]">
              Unavailable Requested Information
            </h2>
            <p className="text-sm text-[var(--mp-muted)]">
              Some information selected in your search preferences does not exist for{' '}
              {data.artistName}:
            </p>
          </div>

          <ul className="space-y-1.5 text-sm text-[var(--mp-text)] list-disc pl-5">
            {data.missingInfo.map((item) => (
              <li key={item.key}>
                <span className="font-semibold">{item.label}:</span> {item.reason}
              </li>
            ))}
          </ul>

          <div className="pt-3 border-t border-[var(--mp-border)] space-y-3">
            <p className="text-xs font-semibold text-[var(--mp-text)]">
              Would you like to include any other sections before regenerating the page?
            </p>
            <div className="flex flex-wrap gap-2">
              {FILTER_DEFINITIONS.filter((def) => !draftPreferences[def.key]).map((def) => (
                <button
                  key={def.key}
                  type="button"
                  onClick={() =>
                    setDraftPreferences((prev) => ({
                      ...prev,
                      [def.key]: true,
                    }))
                  }
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-[var(--mp-surface)] text-[var(--mp-text)] border border-[var(--mp-border)] hover:border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint-hover)] transition-colors cursor-pointer"
                >
                  + Include {def.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleRegenerateClick}
                disabled={isRegenerating}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`}
                />
                <span>{isRegenerating ? 'Regenerating...' : 'Regenerate Page'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 1. LEAD SECTION: Name, Age, Picture, Background Summary & Biography */}
      <article className="space-y-12">
        <section className="border-b border-[var(--mp-border)] pb-10">
          <div
            className={`grid gap-8 items-stretch ${
              filters.pictures ? 'lg:grid-cols-12' : 'grid-cols-1'
            }`}
          >
            {filters.pictures && (
              <div className="lg:col-span-5">
                <figure className="h-full flex flex-col">
                  <div className="w-full aspect-[4/3] lg:aspect-auto lg:flex-1 min-h-[280px] rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-tint)] overflow-hidden flex items-center justify-center">
                    {data.pictureUrl && !portraitFailed ? (
                      <img
                        src={data.pictureUrl}
                        alt={`Portrait of ${data.artistName}`}
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[var(--mp-tint)]">
                        <Music2 className="w-12 h-12 text-[var(--mp-accent)] mb-3" strokeWidth={1.5} />
                        <div className="font-heading text-2xl font-semibold text-[var(--mp-text)]">
                          {data.artistName}
                        </div>
                        <div className="text-xs text-[var(--mp-muted)] mt-1">
                          {data.genre}
                        </div>
                      </div>
                    )}
                  </div>
                  <figcaption className="text-xs text-[var(--mp-muted)] italic mt-2">
                    Archive portrait — {data.artistName}
                  </figcaption>
                </figure>
              </div>
            )}

            <div className={filters.pictures ? 'lg:col-span-7 space-y-5' : 'space-y-5'}>
              <div className="space-y-2 border-b border-[var(--mp-border)] pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--mp-accent)] uppercase tracking-wider">
                  <span>{data.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span>{data.origin}</span>
                  <span aria-hidden="true">·</span>
                  <span>{data.ageOrActiveYears}</span>
                </div>

                <h1 className="font-heading text-4xl md:text-5xl font-semibold text-[var(--mp-text)] leading-tight">
                  {data.artistName}
                </h1>
              </div>

              {/* Background Summary */}
              {data.summary && (
                <p className="text-base md:text-lg font-medium text-[var(--mp-text)] leading-relaxed max-w-prose">
                  {data.summary}
                </p>
              )}

              {/* Full Biography (if enabled) */}
              {filters.biography && biographyParagraphs.length > 0 && (
                <div className="space-y-4 pt-2 max-w-prose">
                  <h2 className="font-heading text-2xl font-semibold text-[var(--mp-text)]">
                    Artist Biography
                  </h2>
                  {biographyParagraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className={`text-base text-[var(--mp-text-body)] leading-relaxed ${
                        idx === 0 ? 'editorial-drop-cap' : ''
                      }`}
                    >
                      {para}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. LATEST NEWS (Newspaper-like article, 1-2 medium paragraphs per story, NO story headings, NO separating lines, source link at end of last paragraph) */}
        {filters.latestNews && data.latestNews.length > 0 && (
          <section className="border-b border-[var(--mp-border)] pb-10 space-y-5">
            <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)] border-b border-[var(--mp-border)] pb-2">
              Latest News
            </h2>

            <div className="newspaper-columns space-y-8">
              {data.latestNews.map((story, idx) => {
                const storyParagraphs = story.paragraphs.slice(0, 2);
                return (
                  <div
                    key={idx}
                    className="break-inside-avoid space-y-3"
                  >
                    {storyParagraphs.map((paragraph, pIdx) => {
                      const isLastParagraph = pIdx === storyParagraphs.length - 1;
                      return (
                        <p
                          key={pIdx}
                          className={`text-sm md:text-base text-[var(--mp-text-body)] leading-relaxed ${
                            idx === 0 && pIdx === 0 ? 'editorial-drop-cap' : ''
                          }`}
                        >
                          {paragraph}
                          {isLastParagraph && (
                            <>
                              {' '}
                              <a
                                href={story.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[var(--mp-accent)] hover:text-[var(--mp-text)] underline decoration-[var(--mp-border-strong)] underline-offset-4 whitespace-nowrap"
                              >
                                <span>
                                  {story.sourceName}
                                  {story.publishedDate ? ` (${story.publishedDate})` : ''}
                                </span>
                                <ExternalLink className="w-3 h-3 inline" />
                              </a>
                            </>
                          )}
                        </p>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. TOP TRACKS (5 tracks, Album Cover beside number, Platform Switcher, 30s Preview + Stream button) */}
        {filters.topTracks && data.topTracks.length > 0 && (
          <section className="border-b border-[var(--mp-border)] pb-10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--mp-border)] pb-3">
              <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)]">
                Top Tracks
              </h2>

              <div
                role="group"
                aria-label="Select streaming platform"
                className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--mp-surface)] border border-[var(--mp-border)]"
              >
                {STREAMING_PLATFORMS.map((platform) => {
                  const active = selectedPlatform === platform;
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => setSelectedPlatform(platform)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                        active
                          ? 'bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)]'
                          : 'bg-transparent text-[var(--mp-muted)] hover:text-[var(--mp-text)] hover:bg-[var(--mp-tint)]'
                      }`}
                    >
                      {platform}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-surface)] divide-y divide-[var(--mp-border)] overflow-hidden">
              {data.topTracks.slice(0, 5).map((track, idx) => {
                const trackKey = `${data.id}-track-${idx}`;
                const isThisPlaying =
                  playback.trackKey === trackKey && playback.isPlaying;
                const progressPct = isThisPlaying
                  ? Math.min(
                      100,
                      (playback.elapsedSeconds / playback.durationSeconds) * 100
                    )
                  : 0;
                const trackCoverFailed = failedTrackCovers[trackKey];

                return (
                  <div
                    key={trackKey}
                    className="py-4 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--mp-surface-alt)] transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <span className="font-heading text-xl font-semibold text-[var(--mp-accent)] tabular-nums w-7 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="w-12 h-12 rounded-lg border border-[var(--mp-border)] bg-[var(--mp-tint)] overflow-hidden shrink-0 flex items-center justify-center">
                        {track.albumCoverUrl && !trackCoverFailed ? (
                          <img
                            src={track.albumCoverUrl}
                            alt={`Album cover for ${track.album || track.title}`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedTrackCovers((prev) => ({
                                ...prev,
                                [trackKey]: true,
                              }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Music2 className="w-5 h-5 text-[var(--mp-accent)]" strokeWidth={1.5} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-heading text-lg font-semibold text-[var(--mp-text)] truncate">
                          {track.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--mp-muted)] mt-0.5">
                          {track.album && <span className="truncate">{track.album}</span>}
                          {track.album && track.duration && (
                            <span aria-hidden="true">·</span>
                          )}
                          {track.duration && (
                            <span className="tabular-nums">{track.duration}</span>
                          )}
                        </div>

                        {isThisPlaying && (
                          <div className="mt-2 flex items-center gap-2 max-w-xs">
                            <div className="flex-1 h-1.5 rounded-full bg-[var(--mp-tint)] border border-[var(--mp-border-strong)] overflow-hidden">
                              <div
                                className="h-full bg-[var(--mp-btn-bg)] transition-[width] duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold tabular-nums text-[var(--mp-text)]">
                              0:{String(playback.elapsedSeconds).padStart(2, '0')} / 0:30
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          audioPreviewManager.toggle(
                            trackKey,
                            track.previewUrl,
                            track.title
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                          isThisPlaying
                            ? 'bg-[var(--mp-tint)] text-[var(--mp-text)] border-[var(--mp-border-strong)]'
                            : 'bg-[var(--mp-surface)] text-[var(--mp-text)] border-[var(--mp-border)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)]'
                        }`}
                      >
                        {isThisPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>Stop Preview</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>Preview 30s</span>
                          </>
                        )}
                      </button>

                      <a
                        href={getTrackStreamingUrl(track)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
                      >
                        <span>Stream on {selectedPlatform}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. UPCOMING / MOST RECENT TOUR DATES */}
        {filters.tourDates && data.tourDates.length > 0 && (
          <section className="border-b border-[var(--mp-border)] pb-10 space-y-5">
            <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)] border-b border-[var(--mp-border)] pb-2">
              Tour Dates
            </h2>

            <div className="overflow-x-auto rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-surface)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--mp-border)] bg-[var(--mp-surface-alt)] text-xs font-semibold uppercase tracking-wider text-[var(--mp-accent)]">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--mp-border)] text-sm">
                  {data.tourDates.map((stop, idx) => (
                    <tr key={idx} className="hover:bg-[var(--mp-surface-alt)] transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[var(--mp-text)] tabular-nums whitespace-nowrap">
                        {stop.date}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--mp-text)]">{stop.venue}</td>
                      <td className="py-3.5 px-4 text-[var(--mp-muted)]">{stop.city}</td>
                      <td className="py-3.5 px-4 text-right font-semibold text-[var(--mp-accent)] whitespace-nowrap">
                        {stop.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 5. ALBUM RELEASES (Albums & Popular EPs; cover is main focus; year, name, 1-sentence description smaller below) */}
        {filters.albumReleases && data.albumReleases.length > 0 && (
          <section className="border-b border-[var(--mp-border)] pb-10 space-y-6">
            <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)] border-b border-[var(--mp-border)] pb-2">
              Album Releases
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {data.albumReleases.map((album, idx) => {
                const coverKey = `${data.id}-album-${idx}`;
                const coverFailed = failedAlbumCovers[coverKey];

                return (
                  <article key={coverKey} className="space-y-3">
                    <div className="w-full aspect-square rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-tint)] overflow-hidden flex items-center justify-center">
                      {album.coverUrl && !coverFailed ? (
                        <img
                          src={album.coverUrl}
                          alt={`Album cover for ${album.title}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedAlbumCovers((prev) => ({
                              ...prev,
                              [coverKey]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[var(--mp-tint)]">
                          <Music2 className="w-10 h-10 text-[var(--mp-accent)] mb-2" strokeWidth={1.5} />
                          <div className="font-heading text-base font-semibold text-[var(--mp-text)] leading-snug">
                            {album.title}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Smaller metadata & brief 1-sentence description below the dominant album cover */}
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[var(--mp-accent)] tabular-nums">
                        {album.year}
                        {album.releaseType === 'EP' ? ' · EP' : ''}
                      </div>
                      <h3 className="font-heading text-sm font-semibold text-[var(--mp-text)] leading-snug">
                        {album.title}
                      </h3>
                      <p className="text-xs text-[var(--mp-muted)] leading-relaxed">
                        {album.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. SOCIAL MEDIA LINKS */}
        {filters.socialMedia && data.socialMedia.length > 0 && (
          <section className="border-b border-[var(--mp-border)] pb-10 space-y-5">
            <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)] border-b border-[var(--mp-border)] pb-2">
              Social Media
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.socialMedia.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-surface)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
                >
                  <div className="min-w-0">
                    <div className="font-heading text-base font-semibold text-[var(--mp-text)]">
                      {link.platform}
                    </div>
                    {link.handle && (
                      <div className="text-xs text-[var(--mp-muted)] truncate mt-0.5">
                        {link.handle}
                      </div>
                    )}
                  </div>
                  <ExternalLink className="w-4 h-4 text-[var(--mp-accent)] shrink-0" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* 7. PERSONAL PROJECTS (Only if enabled AND applies) */}
        {filters.personalProjects && data.personalProjects.length > 0 && (
          <section className="border-b border-[var(--mp-border)] pb-10 space-y-5">
            <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)] border-b border-[var(--mp-border)] pb-2">
              Personal Projects
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {data.personalProjects.map((project, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl border border-[var(--mp-border-strong)] bg-[var(--mp-tint)] space-y-2"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--mp-accent)]">
                    <span>{project.category}</span>
                    {project.year && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{project.year}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-heading text-xl font-semibold text-[var(--mp-text)]">
                    {project.title}
                  </h3>
                  <p className="text-sm text-[var(--mp-muted)] leading-relaxed">
                    {project.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* User's Edition: Custom Requested Additions Generated Below Original Page */}
        {data.customSections && data.customSections.length > 0 && (
          <div id="custom-sections-anchor" className="space-y-12">
            {data.customSections.map((sec, idx) => (
              <section
                key={idx}
                className="border-b border-[var(--mp-border)] pb-10 space-y-5"
              >
                <h2 className="font-heading text-3xl font-semibold text-[var(--mp-text)] border-b border-[var(--mp-border)] pb-2">
                  {sec.title}
                </h2>
                {sec.content && (
                  <div className="space-y-3 max-w-prose">
                    {sec.content
                      .split(/\n+/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((para, pIdx) => (
                        <p
                          key={pIdx}
                          className="text-sm md:text-base text-[var(--mp-text-body)] leading-relaxed"
                        >
                          {renderTextWithInlineLinks(para)}
                        </p>
                      ))}
                  </div>
                )}

                {sec.links && sec.links.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                    {sec.links.map((link, lIdx) => (
                      <a
                        key={lIdx}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-surface)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
                      >
                        <div className="min-w-0">
                          <div className="font-heading text-base font-semibold text-[var(--mp-text)] truncate">
                            {link.label}
                          </div>
                          {link.subtitle && (
                            <div className="text-xs text-[var(--mp-muted)] truncate mt-0.5">
                              {link.subtitle}
                            </div>
                          )}
                        </div>
                        <ExternalLink className="w-4 h-4 text-[var(--mp-accent)] shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </article>

      {/* Smaller Side-Anchored Minimizable / Maximizable Chat Box on Artist Page */}
      <div className="fixed bottom-5 right-5 z-30 w-80 sm:w-96 max-w-[calc(100vw-2.5rem)]">
        <ChatBox
          messages={chatMessages}
          onSendMessage={onSendChatMessage}
          isLoading={isChatLoading}
          isOnArtistPage
          artistName={data.artistName}
        />
      </div>
    </main>
  );
};
