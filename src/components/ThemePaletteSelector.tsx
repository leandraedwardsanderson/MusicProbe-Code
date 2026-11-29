import React from 'react';
import type { ThemeMode } from '../types';

interface ThemeOption {
  id: ThemeMode;
  label: string;
  primaryColor: string;
  secondaryColor: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'orange',
    label: 'Orange',
    primaryColor: '#ff9b54',
    secondaryColor: '#ce4257',
  },
  {
    id: 'blue',
    label: 'Blue',
    primaryColor: '#edf2fb',
    secondaryColor: '#abc4ff',
  },
  {
    id: 'light',
    label: 'Light',
    primaryColor: '#fdf1ea',
    secondaryColor: '#a98088',
  },
  {
    id: 'dark',
    label: 'Dark',
    primaryColor: '#3A0519',
    secondaryColor: '#EF88AD',
  },
  {
    id: 'simple',
    label: 'Simple',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  },
];

interface ThemePaletteSelectorProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
}

export const ThemePaletteSelector: React.FC<ThemePaletteSelectorProps> = ({
  theme,
  onChangeTheme,
}) => {
  return (
    <div
      role="group"
      aria-label="Theme color palette"
      className="flex flex-wrap items-center gap-3.5"
    >
      {THEME_OPTIONS.map((option) => {
        const isActive = theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChangeTheme(option.id)}
            aria-pressed={isActive}
            aria-label={`${option.label} theme`}
            className="group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-accent)] rounded-lg"
          >
            <span
              className={`w-7 h-7 rounded-full overflow-hidden block transition-transform group-hover:scale-105 ${
                isActive
                  ? 'ring-2 ring-[var(--mp-text)] ring-offset-2 ring-offset-[var(--mp-bg)]'
                  : 'border border-[var(--mp-border-strong)]'
              }`}
            >
              <svg
                viewBox="0 0 32 32"
                className="w-full h-full block"
                aria-hidden="true"
              >
                <path d="M0 0 L32 0 L0 32 Z" fill={option.primaryColor} />
                <path d="M32 0 L32 32 L0 32 Z" fill={option.secondaryColor} />
              </svg>
            </span>
            <span
              className={`text-[11px] leading-none transition-colors ${
                isActive
                  ? 'font-semibold text-[var(--mp-text)]'
                  : 'font-medium text-[var(--mp-muted)] group-hover:text-[var(--mp-text)]'
              }`}
            >
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
