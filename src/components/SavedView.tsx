import React from 'react';
import { ArrowRight, Music2, Trash2 } from 'lucide-react';
import type { ArtistPageData } from '../types';

interface SavedViewProps {
  savedPages: ArtistPageData[];
  onOpenPage: (page: ArtistPageData) => void;
  onRemovePage: (id: string) => void;
  onGoExplore: () => void;
}

export const SavedView: React.FC<SavedViewProps> = ({
  savedPages,
  onOpenPage,
  onRemovePage,
  onGoExplore,
}) => {
  return (
    <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <section className="border-b border-[var(--mp-border)] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl font-semibold text-[var(--mp-text)]">
            Saved Pages
          </h1>
          <p className="text-sm text-[var(--mp-muted)] mt-1.5">
            Artist editions you have archived for quick reading.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoExplore}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--mp-tint)] text-[var(--mp-text)] border border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
        >
          Explore More Artists
        </button>
      </section>

      {savedPages.length === 0 ? (
        <section className="p-10 rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-tint)] text-center space-y-4">
          <h2 className="font-heading text-2xl font-semibold text-[var(--mp-text)]">
            No Saved Pages Yet
          </h2>
          <p className="text-sm text-[var(--mp-muted)] max-w-md mx-auto leading-relaxed">
            When you generate an artist page on the Explore tab, click Save Page at the
            top to keep it here.
          </p>
          <div>
            <button
              type="button"
              onClick={onGoExplore}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors cursor-pointer"
            >
              <span>Go to Explore</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedPages.map((page) => {
            const savedDate = new Intl.DateTimeFormat('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }).format(new Date(page.generatedAt));

            return (
              <article
                key={page.id}
                className="rounded-2xl border border-[var(--mp-border)] bg-[var(--mp-surface)] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] border-b border-[var(--mp-border)] bg-[var(--mp-tint)] overflow-hidden flex items-center justify-center">
                    {page.pictureUrl ? (
                      <img
                        src={page.pictureUrl}
                        alt={page.artistName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Music2 className="w-10 h-10 text-[var(--mp-accent)]" strokeWidth={1.5} />
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--mp-accent)]">
                      <span>{page.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--mp-muted)]">Saved {savedDate}</span>
                    </div>
                    <h2 className="font-heading text-2xl font-semibold text-[var(--mp-text)] leading-snug">
                      {page.artistName}
                    </h2>
                    <p className="text-sm text-[var(--mp-muted)] line-clamp-3 leading-relaxed">
                      {page.summary}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[var(--mp-border)] bg-[var(--mp-surface-alt)] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenPage(page)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors cursor-pointer"
                  >
                    <span>Open Page</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemovePage(page.id)}
                    aria-label={`Remove ${page.artistName} from saved`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--mp-surface)] text-[var(--mp-text)] border border-[var(--mp-border)] hover:border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
};
