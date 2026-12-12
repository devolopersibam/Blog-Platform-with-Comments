import React, { useEffect, useRef, useState } from 'react';
import { Check, Image as ImageIcon, RefreshCw, Search, Upload, X } from 'lucide-react';
import {
  OPEN_SOURCE_AVATAR_SEEDS,
  OPEN_SOURCE_COVER_PRESETS,
  OpenverseImage,
  getAvatarUrl,
  getCoverImageUrl,
  readImageFileAsDataUrl,
  searchOpenverseImages,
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
  const [searchResults, setSearchResults] = useState<OpenverseImage[]>([]);

  const [customSeed, setCustomSeed] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  if (!isOpen) return null;

  const isAvatar = mode === 'avatar';
  const quickTags = isAvatar ? AVATAR_SEARCH_TAGS : COVER_SEARCH_TAGS;

  const runOpenverseSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setSearchQuery(trimmed);
    setSearching(true);
    setError(null);
    setHasSearched(true);
    try {
      const results = await searchOpenverseImages(trimmed, 12);
      setSearchResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search Openverse');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runOpenverseSearch(searchQuery);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
    setError(null);
  };

  const handleGenerateFromSeed = (e: React.FormEvent) => {
    e.preventDefault();
    const seed = customSeed.trim() || `journal-${Date.now()}`;
    const generated = isAvatar ? getAvatarUrl(seed) : getCoverImageUrl(seed);
    onSelect(generated);
    onClose();
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customUrl.trim();
    if (!trimmed) return;
    onSelect(trimmed);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isAvatar) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 1000);
      onSelect(dataUrl);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white/95 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl border border-slate-200/80">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {isAvatar ? 'Choose Profile Picture' : 'Choose Cover Image'}
              </h3>
              <p className="text-xs text-slate-500">
                {isAvatar
                  ? 'Search Openverse (free commercial use), pick an avatar, or paste a URL'
                  : 'Search Openverse (free commercial use), pick a cover, upload, or paste a URL'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Openverse Search */}
        <div className="mb-6">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Openverse free commercial images..."
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-xl transition disabled:opacity-50 shrink-0"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
            {hasSearched && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition shrink-0"
              >
                Clear
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            <span className="text-[11px] text-slate-400 font-medium mr-1">Openverse tags:</span>
            {quickTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => void runOpenverseSearch(tag)}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition capitalize"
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

        {/* Openverse Search Results */}
        {hasSearched && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Openverse Results ({searchResults.length})
              </p>
              <a
                href="https://openverse.org/"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-slate-500 hover:text-slate-900 underline"
              >
                Powered by Openverse
              </a>
            </div>

            {searching ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-2xl border border-slate-100">
                No Openverse images found for &ldquo;{searchQuery}&rdquo;. Try another keyword.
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
                        className="w-full h-24 object-cover bg-slate-100 group-hover:scale-105 transition duration-300"
                      />
                      <div className="px-2.5 py-1.5 bg-white">
                        <div className="text-[11px] font-medium text-slate-700 truncate">
                          {img.title}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          CC-{img.license} • {img.creator}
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

        {/* Preset Gallery */}
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase text-slate-500 mb-3">
            {isAvatar ? 'Quick DiceBear Avatars' : 'Quick Cover Presets'}
          </p>

          {isAvatar ? (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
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
                    className={`relative p-2 rounded-2xl border transition flex flex-col items-center gap-1.5 ${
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
                    <span className="text-[10px] font-medium text-slate-600 truncate w-full text-center">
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
                      className="w-full h-24 object-cover group-hover:scale-105 transition duration-300"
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

        {/* Generate by Keyword (+ Upload from Device ONLY for blog covers) */}
        <div
          className={`grid grid-cols-1 ${
            isAvatar ? '' : 'sm:grid-cols-2'
          } gap-4 pt-4 border-t border-slate-100`}
        >
          <form onSubmit={handleGenerateFromSeed} className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Generate by Keyword
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSeed}
                onChange={(e) => setCustomSeed(e.target.value)}
                placeholder={isAvatar ? 'e.g. ocean-dev' : 'e.g. minimalist-desk'}
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-xl transition shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generate</span>
              </button>
            </div>
          </form>

          {!isAvatar && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Upload from Device
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Processing...' : 'Select Image File'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Paste Custom URL */}
        <form onSubmit={handleApplyUrl} className="mt-4 pt-4 border-t border-slate-100 space-y-2">
          <label className="block text-xs font-semibold uppercase text-slate-500">
            Or Paste Image URL
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://openverse.org/..."
              className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition shrink-0"
            >
              Apply URL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
