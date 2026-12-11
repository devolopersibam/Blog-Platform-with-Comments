import React, { useEffect, useRef, useState } from 'react';
import { Check, Image as ImageIcon, RefreshCw, Upload, X } from 'lucide-react';
import {
  OPEN_SOURCE_AVATAR_SEEDS,
  OPEN_SOURCE_COVER_PRESETS,
  getAvatarUrl,
  getCoverImageUrl,
  readImageFileAsDataUrl,
} from '../../lib/media';

interface MediaPickerModalProps {
  isOpen: boolean;
  mode: 'avatar' | 'cover';
  currentUrl: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  mode,
  currentUrl,
  onSelect,
  onClose,
}) => {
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
      setError(null);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isAvatar = mode === 'avatar';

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
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, isAvatar ? 320 : 1000);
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
                  ? 'Select an open-source DiceBear avatar, upload a photo, or paste a URL'
                  : 'Select an open-source Lorem Picsum cover, upload an image, or paste a URL'}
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

        {error && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* Preset Gallery */}
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase text-slate-500 mb-3">
            {isAvatar ? 'Open-Source Avatars' : 'Open-Source Cover Gallery'}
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

        {/* Generate by Keyword + Upload from Device */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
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
              placeholder="https://picsum.photos/seed/..."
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
