import React from 'react';
import { Check } from 'lucide-react';
import {
  ALL_PREFERENCES,
  ESSENTIAL_PREFERENCES,
  FILTER_DEFINITIONS,
  type SearchPreferences,
} from '../types';

interface FilterPreferencesProps {
  preferences: SearchPreferences;
  onChange: (next: SearchPreferences) => void;
  compact?: boolean;
}

export const FilterPreferences: React.FC<FilterPreferencesProps> = ({
  preferences,
  onChange,
  compact = false,
}) => {
  const toggleKey = (key: keyof SearchPreferences) => {
    onChange({
      ...preferences,
      [key]: !preferences[key],
    });
  };

  const isEssentialActive = FILTER_DEFINITIONS.every(
    (def) => preferences[def.key] === ESSENTIAL_PREFERENCES[def.key]
  );

  const isAllActive = FILTER_DEFINITIONS.every(
    (def) => preferences[def.key] === ALL_PREFERENCES[def.key]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--mp-border)]">
        <div>
          <h3 className="font-heading text-lg font-semibold text-[var(--mp-text)]">
            Search Preferences
          </h3>
          {!compact && (
            <p className="text-sm text-[var(--mp-muted)] mt-0.5">
              Select which sections to include in the generated artist page.
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--mp-surface)] border border-[var(--mp-border)] shrink-0">
          <button
            type="button"
            onClick={() => onChange({ ...ESSENTIAL_PREFERENCES })}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
              isEssentialActive
                ? 'bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)]'
                : 'bg-transparent text-[var(--mp-muted)] hover:text-[var(--mp-text)] hover:bg-[var(--mp-tint)]'
            }`}
          >
            Essential
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...ALL_PREFERENCES })}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
              isAllActive
                ? 'bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)]'
                : 'bg-transparent text-[var(--mp-muted)] hover:text-[var(--mp-text)] hover:bg-[var(--mp-tint)]'
            }`}
          >
            Include All Filters
          </button>
        </div>
      </div>

      <div
        className={`grid gap-3 ${
          compact ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {FILTER_DEFINITIONS.map((def) => {
          const checked = preferences[def.key];
          return (
            <div
              key={def.key}
              onClick={() => toggleKey(def.key)}
              className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-colors ${
                checked
                  ? 'bg-[var(--mp-tint)] border-[var(--mp-border-strong)]'
                  : 'bg-[var(--mp-surface)] border-[var(--mp-border)] hover:border-[var(--mp-border-strong)]'
              }`}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-label={def.label}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleKey(def.key);
                }}
                className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                  checked
                    ? 'bg-[var(--mp-btn-bg)] border-[var(--mp-btn-border)] text-[var(--mp-btn-text)]'
                    : 'bg-[var(--mp-surface)] border-[var(--mp-border-strong)] text-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
              <div className="min-w-0 flex-1 select-none">
                <div className="text-sm font-semibold text-[var(--mp-text)] leading-snug">
                  {def.label}
                </div>
                {!compact && (
                  <div className="text-xs text-[var(--mp-muted)] mt-0.5 leading-relaxed">
                    {def.description}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
