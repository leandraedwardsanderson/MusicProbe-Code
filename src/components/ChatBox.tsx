import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Send } from 'lucide-react';
import type { ChatMessage } from '../types';

interface ChatBoxProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isLoading: boolean;
  isOnArtistPage?: boolean;
  artistName?: string;
}

export const ChatBox: React.FC<ChatBoxProps> = ({
  messages,
  onSendMessage,
  isLoading,
  isOnArtistPage = false,
  artistName,
}) => {
  const [input, setInput] = useState('');
  const [isMinimized, setIsMinimized] = useState(isOnArtistPage);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setIsMinimized(isOnArtistPage);
  }, [isOnArtistPage]);

  useEffect(() => {
    if (scrollContainerRef.current && !isMinimized) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isMinimized, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  const quickSuggestions = isOnArtistPage
    ? [
        `Tell me something interesting about ${artistName || 'this artist'}`,
        'Add a YouTube link to their most popular song',
        'Add a section about their major awards',
      ]
    : [
        'Recommend three great indie albums from recent years',
        'Generate a page for Kendrick Lamar',
        'What defines neo-soul production?',
      ];

  return (
    <section
      aria-label="Music conversation prompt"
      className={`rounded-2xl border border-[var(--mp-border-strong)] bg-[var(--mp-surface)] overflow-hidden ${
        isOnArtistPage ? 'shadow-[0_8px_28px_rgba(0,0,0,0.16)]' : ''
      }`}
    >
      {/* Top Bar of Chat Box */}
      <div
        className={`flex items-center justify-between gap-3 bg-[var(--mp-tint)] ${
          isOnArtistPage ? 'px-4 py-2.5' : 'px-5 py-3.5'
        } ${!isMinimized ? 'border-b border-[var(--mp-border)]' : ''}`}
      >
        <div className="min-w-0">
          <h3
            className={`font-heading font-semibold text-[var(--mp-text)] leading-tight truncate ${
              isOnArtistPage ? 'text-sm' : 'text-lg'
            }`}
          >
            {isOnArtistPage
              ? 'MusicProbe Assistant'
              : 'Ask About Music or Request a Page'}
          </h3>
          {!isOnArtistPage && !isMinimized && (
            <p className="text-xs text-[var(--mp-muted)] mt-0.5 truncate">
              Chat about music topics, ask for recommendations, or tell me which artist page to create.
            </p>
          )}
        </div>

        {isOnArtistPage && (
          <button
            type="button"
            onClick={() => setIsMinimized((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[var(--mp-surface)] text-[var(--mp-text)] border border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)]"
            aria-expanded={!isMinimized}
            aria-label={isMinimized ? 'Maximize assistant chat' : 'Minimize assistant chat'}
          >
            {isMinimized ? (
              <>
                <Maximize2 className="w-3 h-3" />
                <span>Open</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3 h-3" />
                <span>Minimize</span>
              </>
            )}
          </button>
        )}
      </div>

      {!isMinimized && (
        <>
          {/* Conversation Stream */}
          <div
            ref={scrollContainerRef}
            className={`overflow-y-auto space-y-3 bg-[var(--mp-surface)] ${
              isOnArtistPage ? 'px-4 py-3 h-64' : 'px-5 py-4 max-h-96 min-h-52'
            }`}
          >
            {messages.length === 0 ? (
              <div className="space-y-3 py-1">
                <p className="text-xs sm:text-sm text-[var(--mp-muted)] leading-relaxed">
                  {isOnArtistPage
                    ? `Ask about ${artistName || 'this artist'}, request page edits, or add sections.`
                    : "Hi there! I'm ready to talk music with you—ask about albums, genres, or tell me any artist you'd like to explore and I'll build their page."}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {quickSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => onSendMessage(suggestion)}
                      disabled={isLoading}
                      className="text-left text-xs font-medium px-3 py-1.5 rounded-xl bg-[var(--mp-tint)] text-[var(--mp-text)] border border-[var(--mp-border)] hover:border-[var(--mp-border-strong)] hover:bg-[var(--mp-tint-hover)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[var(--mp-btn-bg)] border-[var(--mp-btn-border)] text-[var(--mp-btn-text)]'
                        : 'bg-[var(--mp-tint)] border-[var(--mp-border)] text-[var(--mp-text)]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--mp-tint)] border border-[var(--mp-border)] text-xs sm:text-sm text-[var(--mp-muted)]">
                  Writing a response...
                </div>
              </div>
            )}
          </div>

          {/* Prompt Input Row */}
          <form
            onSubmit={handleSubmit}
            className={`flex items-stretch gap-2 border-t border-[var(--mp-border)] bg-[var(--mp-surface-alt)] ${
              isOnArtistPage ? 'p-3' : 'p-4 gap-3'
            }`}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isOnArtistPage
                  ? `Ask or add to ${artistName || 'this page'}...`
                  : 'Ask a music question or request an artist page...'
              }
              disabled={isLoading}
              className="flex-1 min-w-0 px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--mp-surface)] text-[var(--mp-text)] border border-[var(--mp-border-strong)] placeholder:text-[var(--mp-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--mp-accent)] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className={`inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold rounded-xl bg-[var(--mp-btn-bg)] text-[var(--mp-btn-text)] border border-[var(--mp-btn-border)] hover:bg-[var(--mp-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[var(--mp-accent)] ${
                isOnArtistPage ? 'px-3 py-2' : 'px-5 py-2.5'
              }`}
            >
              {!isOnArtistPage && <span>Send</span>}
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </>
      )}
    </section>
  );
};
