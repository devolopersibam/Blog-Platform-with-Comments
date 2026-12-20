import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Image as ImageIcon, RefreshCw, Search, X } from 'lucide-react';
import { authService } from '../../services/authService';
import {
  OPEN_SOURCE_AVATAR_SEEDS,
  OPEN_SOURCE_COVER_PRESETS,
  UnsplashImage,
  getAvatarUrl,
  normalizeTrustedImageUrl,
  searchUnsplashImages,
} from '../../lib/media';

interface MediaPickerModalProps {
  isOpen: boolean;
  mode: 'avatar' | 'cover';
  currentUrl: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

const AVATAR_SEARCH_TAGS = ['portrait', 'avatar', 'illustration', 'abstract'];
const COVER_SEARCH_TAGS = ['minimalist', 'technology', 'workspace', 'architecture'];

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  mode,
  currentUrl,
  onSelect,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResults, setSearchResults] = useState<UnsplashImage[]>([]);

  const [customUrl, setCustomUrl] = useState('');
  const [fetchingGoogle, setFetchingGoogle] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastGooglePhoto = mode === 'avatar' ? authService.getLastGooglePhotoUrl() : null;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isAvatar = mode === 'avatar';
  const quickTags = isAvatar ? AVATAR_SEARCH_TAGS : COVER_SEARCH_TAGS;

  const runUnsplashSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setSearchQuery(trimmed);
    setSearching(true);
    setError(null);
    setHasSearched(true);
    try {
      const results = await searchUnsplashImages(trimmed, 12);
      setSearchResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search Unsplash');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runUnsplashSearch(searchQuery);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
    setError(null);
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customUrl.trim();
    if (!trimmed) return;
    const normalized = normalizeTrustedImageUrl(trimmed);
    if (!normalized) {
      setError('Only trusted drive links (Google, Microsoft, Apple, Jio, Zoho) are allowed.');
      return;
    }
    setError(null);
    onSelect(normalized);
    onClose();
  };

  const handleFetchGooglePhoto = async () => {
    setFetchingGoogle(true);
    setError(null);
    try {
      const url = await authService.fetchGoogleProfilePhoto();
      onSelect(url);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch Google profile photo');
    } finally {
      setFetchingGoogle(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-sm journal-backdrop-enter"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl max-h-[92vh] sm:max-h-[88vh] overflow-y-auto bg-white/95 backdrop-blur-2xl rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl border border-slate-200/80 journal-modal-enter pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate">
                {isAvatar ? 'Choose Profile Picture' : 'Choose Cover Image'}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {isAvatar
                  ? 'Search Unsplash, pick an avatar, or paste a URL'
                  : 'Search Unsplash, pick a cover, or paste a URL'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unsplash Search */}
        <div className="mb-6">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Unsplash"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={searching}
                className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
              {hasSearched && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="px-3.5 py-2.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            <span className="text-[11px] text-slate-400 font-medium mr-1">Tags:</span>
            {quickTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => void runUnsplashSearch(tag)}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors capitalize cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* Unsplash Search Results */}
        {hasSearched && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-slate-600">
                Unsplash Results ({searchResults.length})
              </p>
              <a
                href="https://unsplash.com/"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-slate-500 hover:text-slate-900 underline"
              >
                Powered by Unsplash
              </a>
            </div>

            {searching ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-28 rounded-2xl bg-slate-100" />
                ))}
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-2xl border border-slate-100">
                No Unsplash photos found for &ldquo;{searchQuery}&rdquo;. Try another keyword.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {searchResults.map((img) => {
                  const selected = currentUrl === img.url;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        onSelect(img.url);
                        onClose();
                      }}
                      className={`group relative rounded-2xl overflow-hidden border text-left transition ${
                        selected
                          ? 'border-slate-900 ring-2 ring-slate-900/20'
                          : 'border-slate-200/80 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={img.thumbnail}
                        alt={img.title}
                        className="w-full h-24 object-cover bg-slate-100"
                      />
                      <div className="px-2.5 py-1.5 bg-white">
                        <div className="text-[11px] font-medium text-slate-700 truncate">
                          {img.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          Photo by {img.creator}
                        </div>
                      </div>
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Google Profile Photo (Avatar mode only) */}
        {isAvatar && (
          <div className="mb-6 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {lastGooglePhoto ? (
                <img
                  src={lastGooglePhoto}
                  alt="Google Profile"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-slate-900">Google Profile Photo</p>
                <p className="text-[11px] text-slate-500">
                  {lastGooglePhoto
                    ? 'Use your last Google photo or fetch the latest update'
                    : 'Fetch your profile photo from your Google account'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
              {lastGooglePhoto && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect(lastGooglePhoto);
                    onClose();
                  }}
                  className="flex-1 sm:flex-none px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-full transition-colors text-center cursor-pointer"
                >
                  Use Last Photo
                </button>
              )}
              <button
                type="button"
                disabled={fetchingGoogle}
                onClick={() => void handleFetchGooglePhoto()}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${fetchingGoogle ? 'animate-spin' : ''}`} />
                <span>{fetchingGoogle ? 'Fetching...' : 'Fetch Google Photo'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Preset Gallery */}
        <div className="mb-6">
          <p className="text-xs font-medium text-slate-600 mb-3">
            {isAvatar ? 'Quick DiceBear Avatars' : 'Quick Cover Presets'}
          </p>

          {isAvatar ? (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3">
              {OPEN_SOURCE_AVATAR_SEEDS.map((seed) => {
                const url = getAvatarUrl(seed);
                const selected = currentUrl === url;
                return (
                  <button
                    key={seed}
                    type="button"
                    onClick={() => {
                      onSelect(url);
                      onClose();
                    }}
                    className={`relative p-2.5 rounded-2xl border transition-colors flex flex-col items-center gap-1.5 cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-100 ring-2 ring-slate-900/15'
                        : 'border-slate-200/80 hover:border-slate-400 bg-white'
                    }`}
                  >
                    <img
                      src={url}
                      alt={seed}
                      className="w-12 h-12 rounded-full object-cover bg-slate-50"
                    />
                    <span className="text-[11px] font-medium text-slate-600 truncate w-full text-center">
                      {seed.split(' ')[0]}
                    </span>
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {OPEN_SOURCE_COVER_PRESETS.map((item) => {
                const selected = currentUrl === item.url;
                return (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => {
                      onSelect(item.url);
                      onClose();
                    }}
                    className={`group relative rounded-2xl overflow-hidden border text-left transition ${
                      selected
                        ? 'border-slate-900 ring-2 ring-slate-900/20'
                        : 'border-slate-200/80 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.label}
                      className="w-full h-24 object-cover"
                    />
                    <div className="px-2.5 py-1.5 bg-white text-[11px] font-medium text-slate-700 flex items-center justify-between">
                      <span className="truncate">{item.label}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Paste Custom URL */}
        <form onSubmit={handleApplyUrl} className="pt-4 border-t border-slate-100 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-2">
            <label className="block text-xs font-medium text-slate-600">
              Or Paste Trusted Drive Image URL
            </label>
            <span className="text-[11px] text-slate-400">
              Google, Microsoft, Apple, Jio, Zoho
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => {
                setCustomUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://drive.google.com/... or OneDrive / iCloud / Jio / Zoho"
              className="flex-1 px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              Apply URL
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
