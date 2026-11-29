import { useEffect, useState } from 'react';
import { ArtistPageView } from './components/ArtistPageView';
import { ExploreView } from './components/ExploreView';
import { Header } from './components/Header';
import { SavedView } from './components/SavedView';
import {
  ALL_PREFERENCES,
  type ArtistPageData,
  type ChatAction,
  type ChatMessage,
  type SearchPreferences,
  type ThemeMode,
} from './types';

const SAVED_STORAGE_KEY = 'musicprobe_saved_pages_v1';
const THEME_STORAGE_KEY = 'musicprobe_theme_v1';
const VALID_THEMES: ThemeMode[] = ['orange', 'blue', 'light', 'dark', 'simple'];

function loadSavedTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    if (raw && VALID_THEMES.includes(raw)) return raw;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function loadSavedPages(): ArtistPageData[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'explore' | 'saved'>('explore');
  const [selectedGenre, setSelectedGenre] = useState<string>('All Genres');
  const [preferences, setPreferences] = useState<SearchPreferences>({
    ...ALL_PREFERENCES,
  });

  const [currentArtistPage, setCurrentArtistPage] = useState<ArtistPageData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const [savedPages, setSavedPages] = useState<ArtistPageData[]>(() => loadSavedPages());
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedPages));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPages]);

  const requestArtistGeneration = async (
    artistName: string,
    genreOverride?: string,
    prefsOverride?: SearchPreferences,
    customInstructions?: string
  ) => {
    setIsGenerating(true);
    setGenerationError(null);
    const activePrefs = prefsOverride ?? preferences;
    try {
      const response = await fetch('/api/artists/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artistName,
          genre: genreOverride ?? selectedGenre,
          preferences: activePrefs,
          customInstructions,
        }),
      });
      const data = (await response.json()) as {
        artistPage?: ArtistPageData;
        error?: string;
      };
      if (!response.ok || !data.artistPage) {
        throw new Error(data.error || 'Could not generate the artist page.');
      }

      setCurrentArtistPage(data.artistPage);
      setActiveTab('explore');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not generate the artist page.';
      setGenerationError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateCurrent = async (
    nextPrefs: SearchPreferences,
    customInstructions?: string
  ) => {
    if (!currentArtistPage) return;
    setPreferences(nextPrefs);
    await requestArtistGeneration(
      currentArtistPage.artistName,
      currentArtistPage.genre,
      nextPrefs,
      customInstructions
    );
  };

  const isCurrentSaved = currentArtistPage
    ? savedPages.some(
        (p) =>
          p.id === currentArtistPage.id ||
          p.artistName.toLowerCase() === currentArtistPage.artistName.toLowerCase()
      )
    : false;

  const handleToggleSave = (page: ArtistPageData) => {
    setSavedPages((prev) => {
      const exists = prev.some(
        (p) =>
          p.id === page.id ||
          p.artistName.toLowerCase() === page.artistName.toLowerCase()
      );
      if (exists) {
        return prev.filter(
          (p) =>
            p.id !== page.id &&
            p.artistName.toLowerCase() !== page.artistName.toLowerCase()
        );
      }
      return [page, ...prev];
    });
  };

  const handleRemoveSaved = (id: string) => {
    setSavedPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleOpenSavedPage = (page: ArtistPageData) => {
    setCurrentArtistPage(page);
    setPreferences(page.appliedFilters);
    setActiveTab('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendChatMessage = async (text: string) => {
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const nextHistory = [...chatMessages, userMessage];
    setChatMessages(nextHistory);
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory,
          currentArtistPage,
          currentPreferences: preferences,
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        action?: ChatAction;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get a chat response.');
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'Let me help with that.',
        timestamp: Date.now(),
      };
      setChatMessages((prev) => [...prev, assistantMessage]);

      if (data.action?.type === 'generate_artist' && data.action.artistName) {
        await requestArtistGeneration(
          data.action.artistName,
          data.action.genre ?? selectedGenre,
          preferences
        );
      } else if (
        data.action?.type === 'add_custom_section' &&
        data.action.customSection &&
        currentArtistPage
      ) {
        const addedSection = data.action.customSection;
        const updatedPage: ArtistPageData = {
          ...currentArtistPage,
          customSections: [...(currentArtistPage.customSections ?? []), addedSection],
        };
        setCurrentArtistPage(updatedPage);
        setSavedPages((prev) =>
          prev.map((p) =>
            p.id === updatedPage.id ||
            p.artistName.toLowerCase() === updatedPage.artistName.toLowerCase()
              ? updatedPage
              : p
          )
        );
        window.setTimeout(() => {
          const anchor = document.getElementById('custom-sections-anchor');
          anchor?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else if (data.action?.type === 'regenerate_current' && currentArtistPage) {
        const mergedPrefs: SearchPreferences = {
          ...preferences,
          ...currentArtistPage.appliedFilters,
          ...(data.action.preferencesUpdate ?? {}),
        };
        setPreferences(mergedPrefs);
        await requestArtistGeneration(
          currentArtistPage.artistName,
          currentArtistPage.genre,
          mergedPrefs,
          data.action.customInstructions ?? currentArtistPage.customInstructions
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Something went wrong while chatting.';
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `I ran into a problem: ${msg}`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--mp-bg)] text-[var(--mp-text)] flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        savedCount={savedPages.length}
        hasActiveArtist={Boolean(currentArtistPage)}
        onReturnToExploreHome={() => {
          setCurrentArtistPage(null);
          setGenerationError(null);
          setActiveTab('explore');
        }}
      />

      {isGenerating && (
        <div className="bg-[var(--mp-tint)] border-b border-[var(--mp-border)]">
          <div className="max-w-6xl mx-auto px-6 py-3 text-sm font-semibold text-[var(--mp-text)]">
            Assembling the MusicProbe edition — gathering biography, credible news
            sources, tracks, and releases...
          </div>
        </div>
      )}

      <div className="flex-1">
        {activeTab === 'saved' ? (
          <SavedView
            savedPages={savedPages}
            onOpenPage={handleOpenSavedPage}
            onRemovePage={handleRemoveSaved}
            onGoExplore={() => setActiveTab('explore')}
          />
        ) : currentArtistPage ? (
          <ArtistPageView
            data={currentArtistPage}
            isSaved={isCurrentSaved}
            onToggleSave={handleToggleSave}
            onBackToExplore={() => {
              setCurrentArtistPage(null);
              setGenerationError(null);
            }}
            onRegenerate={handleRegenerateCurrent}
            isRegenerating={isGenerating}
            regenerationError={generationError}
            chatMessages={chatMessages}
            onSendChatMessage={handleSendChatMessage}
            isChatLoading={isChatLoading}
            theme={theme}
            onChangeTheme={setTheme}
          />
        ) : (
          <ExploreView
            selectedGenre={selectedGenre}
            onSelectGenre={setSelectedGenre}
            preferences={preferences}
            onChangePreferences={setPreferences}
            onGenerateArtist={(name, genre) => requestArtistGeneration(name, genre)}
            isGenerating={isGenerating}
            generationError={generationError}
            chatMessages={chatMessages}
            onSendChatMessage={handleSendChatMessage}
            isChatLoading={isChatLoading}
            theme={theme}
            onChangeTheme={setTheme}
          />
        )}
      </div>

      <footer className="border-t border-[var(--mp-border)] bg-[var(--mp-bg)] mt-12">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--mp-muted)]">
          <span className="font-heading text-sm font-semibold text-[var(--mp-text)]">
            MusicProbe
          </span>
          <span>Editorial Music Profiles, News &amp; Streaming Discovery</span>
        </div>
      </footer>
    </div>
  );
}
