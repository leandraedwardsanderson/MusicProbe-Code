import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  GENRES,
  type ArtistSuggestion,
  type ChatMessage,
  type SearchPreferences,
  type ThemeMode,
} from '../types';
import { ChatBox } from './ChatBox';
import { FilterPreferences } from './FilterPreferences';
import { ThemePaletteSelector } from './ThemePaletteSelector';

interface ExploreViewProps {
  selectedGenre: string;
  onSelectGenre: (genre: string) => void;
  preferences: SearchPreferences;
  onChangePreferences: (next: SearchPreferences) => void;
  onGenerateArtist: (artistName: string, genre?: string) => void;
  isGenerating: boolean;
  generationError: string | null;
  chatMessages: ChatMessage[];
  onSendChatMessage: (text: string) => Promise<void>;
  isChatLoading: boolean;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  selectedGenre,
  onSelectGenre,
  preferences,
  onChangePreferences,
  onGenerateArtist,
  isGenerating,
  generationError,
  chatMessages,
  onSendChatMessage,
  isChatLoading,
  theme,
  onChangeTheme,
}) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<ArtistSuggestion[]>([]);
  const [genreShowcase, setGenreShowcase] = useState<ArtistSuggestion[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);

  // Load notable artists whenever genre changes
  useEffect(() => {
    let cancelled = false;
    async function loadGenreArtists() {
      try {
        const res = await fetch(
          `/api/artists/suggest?q=&genre=${encodeURIComponent(selectedGenre)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: ArtistSuggestion[] };
        if (!cancelled) {
          setGenreShowcase((data.suggestions ?? []).slice(0, 6));
        }
      } catch {
        // Ignore transient suggestion errors
      }
    }
    loadGenreArtists();
    return () => {
      cancelled = true;
    };
  }, [selectedGenre]);

  // Predictive typing debounced fetch
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions(genreShowcase);
      setActiveIndex(-1);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSuggesting(true);
      try {
        const res = await fetch(
          `/api/artists/suggest?q=${encodeURIComponent(trimmed)}&genre=${encodeURIComponent(
            selectedGenre
          )}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: ArtistSuggestion[] };
        if (!cancelled) {
          setSuggestions(data.suggestions ?? []);
          setActiveIndex(-1);
        }
      } catch {
        // Keep current suggestions on transient error
      } finally {
        if (!cancelled) setIsSuggesting(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, selectedGenre, genreShowcase]);

  // Close predictive dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target =
      activeIndex >= 0 && suggestions[activeIndex]
        ? suggestions[activeIndex].name
        : query.trim();
    if (!target || isGenerating) return;
    setIsDropdownOpen(false);
    onGenerateArtist(target, selectedGenre);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isDropdownOpen && suggestions.length > 0 && e.key === 'ArrowDown') {
      setIsDropdownOpen(true);
      setActiveIndex(0);
      return;
    }
    if (!isDropdownOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1 < suggestions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  const selectSuggestion = (artist: ArtistSuggestion) => {
    setQuery(artist.name);
    setIsDropdownOpen(false);
    onGenerateArtist(artist.name, artist.genre);
  };

  return (
    <main className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      {/* Newspaper Lead Banner */}
      <section className="border-b border-[var(--mp-border)] pb-8">
        <div className="max-w-3xl space-y-3">
          <h1 className="font-heading text-4xl md:text-5xl font-semibold text-[var(--mp-text)] leading-tight">
            Explore Artists
          </h1>
          <p className="text-base text-[var(--mp-muted)] leading-relaxed">
            Search any musician across genres, choose the sections you want to read,
            and open a tailored newspaper edition with credible news, top tracks,
            album releases, and tour schedules.
          </p>
        </div>

        {/* Genre Selection Strip */}
        <div className="mt-6">
          <div className="text-xs font-semibold tracking-wider uppercase text-[var(--mp-accent)] mb-2.5">
            Browse by Genre
          </div>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((genre) => {
              const isSelected = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => onSelectGenre(genre)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                    isSelected
                      ? 'bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border-[var(--mp-btn-border)]'
                      : 'bg-[var(--mp-surface)] text-[var(--mp-text)] border-[var(--mp-border)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)]'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {/* Predictive Search Bar with Theme Color Palette Selector Above Generate Page */}
        <div ref={searchWrapperRef} className="relative mt-6">
          <div className="flex justify-end mb-3">
            <ThemePaletteSelector theme={theme} onChangeTheme={onChangeTheme} />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-[var(--mp-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onKeyDown={handleKeyDown}
                placeholder={`Search ${
                  selectedGenre === 'All Genres' ? 'any music artist' : `${selectedGenre} artists`
                }...`}
                aria-label="Search artists"
                aria-autocomplete="list"
                aria-expanded={isDropdownOpen}
                className="w-full pl-11 pr-4 py-3.5 text-base rounded-xl bg-[var(--mp-surface)] text-[var(--mp-text)] border border-[var(--mp-border-strong)] placeholder:text-[var(--mp-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--mp-accent)]"
              />

              {/* Predictive Typing Suggestions */}
              {isDropdownOpen && (suggestions.length > 0 || isSuggesting) && (
                <div
                  role="listbox"
                  className="absolute left-0 right-0 top-full mt-1 z-30 bg-[var(--mp-surface)] rounded-xl border border-[var(--mp-border-strong)] max-h-72 overflow-y-auto shadow-sm"
                >
                  {isSuggesting && suggestions.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-[var(--mp-muted)]">
                      Searching artists...
                    </div>
                  ) : (
                    suggestions.map((item, idx) => (
                      <button
                        key={`${item.name}-${item.genre}`}
                        type="button"
                        role="option"
                        aria-selected={idx === activeIndex}
                        onClick={() => selectSuggestion(item)}
                        className={`w-full flex items-center justify-between gap-4 px-4 py-3 text-left border-t first:border-t-0 border-[var(--mp-border)] transition-colors cursor-pointer ${
                          idx === activeIndex
                            ? 'bg-[var(--mp-tint)]'
                            : 'bg-[var(--mp-surface)] hover:bg-[var(--mp-tint)]/70'
                        }`}
                      >
                        <span className="font-heading text-base font-semibold text-[var(--mp-text)] truncate">
                          {item.name}
                        </span>
                        <span className="text-xs font-medium text-[var(--mp-muted)] whitespace-nowrap shrink-0">
                          {item.genre}
                          {item.country ? ` · ${item.country}` : ''}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!query.trim() || isGenerating}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
            >
              <span>{isGenerating ? 'Generating Page...' : 'Generate Page'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {generationError && (
            <div
              role="alert"
              className="mt-4 px-4 py-3 rounded-xl bg-[var(--mp-tint)] border border-[var(--mp-border-strong)] text-sm text-[var(--mp-text)]"
            >
              {generationError}
            </div>
          )}
        </div>

        {/* Genre Quick Picks */}
        {genreShowcase.length > 0 && (
          <div className="mt-6 pt-5 border-t border-[var(--mp-border)]">
            <div className="text-xs font-semibold text-[var(--mp-muted)] mb-3">
              {selectedGenre === 'All Genres'
                ? 'Featured Artists'
                : `${selectedGenre} Artists to Explore`}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {genreShowcase.map((artist) => (
                <button
                  key={artist.name}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => selectSuggestion(artist)}
                  className="text-left p-3.5 rounded-2xl bg-[var(--mp-surface)] border border-[var(--mp-border)] hover:bg-[var(--mp-tint)] hover:border-[var(--mp-border-strong)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="font-heading text-sm font-semibold text-[var(--mp-text)] truncate">
                    {artist.name}
                  </div>
                  <div className="text-xs text-[var(--mp-accent)] mt-0.5 truncate">
                    {artist.genre}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Search Preferences */}
      <section className="border-b border-[var(--mp-border)] pb-10">
        <FilterPreferences
          preferences={preferences}
          onChange={onChangePreferences}
        />
      </section>

      {/* Interactive Chat Box Below Search Preferences */}
      <section className="pb-6">
        <ChatBox
          messages={chatMessages}
          onSendMessage={onSendChatMessage}
          isLoading={isChatLoading}
          isOnArtistPage={false}
        />
      </section>
    </main>
  );
};
