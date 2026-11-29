import React from 'react';

interface HeaderProps {
  activeTab: 'explore' | 'saved';
  onSelectTab: (tab: 'explore' | 'saved') => void;
  savedCount: number;
  hasActiveArtist: boolean;
  onReturnToExploreHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  savedCount,
  hasActiveArtist,
  onReturnToExploreHome,
}) => {
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="bg-[var(--mp-bg)] border-b border-[var(--mp-border)]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-8 py-5">
          {/* Zone 1: Single-line Masthead Title */}
          <button
            type="button"
            onClick={onReturnToExploreHome}
            className="text-left font-heading text-3xl md:text-4xl font-semibold tracking-tight text-[var(--mp-text)] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
          >
            MusicProbe
          </button>

          {/* Zone 2: Primary Navigation Tabs */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-8"
          >
            <button
              type="button"
              onClick={() => onSelectTab('explore')}
              className={`py-1.5 text-sm font-medium tracking-wide whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                activeTab === 'explore'
                  ? 'border-[var(--mp-accent)] text-[var(--mp-text)] font-semibold'
                  : 'border-transparent text-[var(--mp-muted)] hover:text-[var(--mp-text)] hover:border-[var(--mp-border-strong)]'
              }`}
            >
              Explore
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('saved')}
              className={`py-1.5 text-sm font-medium tracking-wide whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                activeTab === 'saved'
                  ? 'border-[var(--mp-accent)] text-[var(--mp-text)] font-semibold'
                  : 'border-transparent text-[var(--mp-muted)] hover:text-[var(--mp-text)] hover:border-[var(--mp-border-strong)]'
              }`}
            >
              Saved{savedCount > 0 ? ` (${savedCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: Primary Context / Edition Action */}
          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden lg:inline text-xs font-medium text-[var(--mp-muted)] whitespace-nowrap">
              {formattedDate}
            </span>
            {hasActiveArtist && activeTab === 'explore' && (
              <button
                type="button"
                onClick={onReturnToExploreHome}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--mp-tint)] text-[var(--mp-text)] border border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
              >
                New Search
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
