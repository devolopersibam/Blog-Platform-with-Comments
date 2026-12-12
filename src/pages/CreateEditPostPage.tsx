import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { OPEN_SOURCE_COVER_IMAGES } from '../lib/media';
import { postService, generateSlug } from '../services/postService';
import { Category } from '../types';
import { Toast } from '../components/common/Toast';
import { MediaPickerModal } from '../components/common/MediaPickerModal';
import { ArrowLeft, Save, Eye, PenSquare, Image as ImageIcon } from 'lucide-react';

export const CreateEditPostPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = !!id;
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [draftId, setDraftId] = useState<string | null>(id || null);
  const [title, setTitle] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [category, setCategory] = useState<Category>('Design');
  const [coverImage, setCoverImage] = useState<string>(OPEN_SOURCE_COVER_IMAGES[0]);
  const [excerpt, setExcerpt] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [published, setPublished] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [coverPickerOpen, setCoverPickerOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [fetching, setFetching] = useState<boolean>(isEditMode);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hasLoadedRef = useRef<boolean>(!isEditMode);

  // Sample default cover images (open-source, free for commercial use)
  const sampleCovers = OPEN_SOURCE_COVER_IMAGES;
  const localDraftKey = user ? `journal_local_draft_${user.id}` : null;

  useEffect(() => {
    if (isEditMode && id) {
      const loadPost = async () => {
        setFetching(true);
        try {
          const post = await postService.getPostById(id);
          if (post) {
            setDraftId(post.id);
            setTitle(post.title);
            setSlug(post.slug);
            setCategory(post.category);
            setCoverImage(post.cover_image);
            setExcerpt(post.excerpt);
            setContent(post.content);
            setPublished(post.published);
          } else {
            setToastMessage('Post not found');
          }
        } catch (err: any) {
          setToastMessage(err.message || 'Error loading post');
        } finally {
          hasLoadedRef.current = true;
          setFetching(false);
        }
      };
      loadPost();
    } else if (localDraftKey) {
      try {
        const raw = localStorage.getItem(localDraftKey);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.title) setTitle(saved.title);
          if (saved.slug) setSlug(saved.slug);
          if (saved.category) setCategory(saved.category);
          if (saved.coverImage) setCoverImage(saved.coverImage);
          if (saved.excerpt) setExcerpt(saved.excerpt);
          if (saved.content) setContent(saved.content);
          if (typeof saved.published === 'boolean') setPublished(saved.published);
        }
      } catch {
        // Ignore invalid local draft
      }
      hasLoadedRef.current = true;
    }
  }, [id, isEditMode, localDraftKey]);

  // Auto-save drafts:
  // - On new posts (!isEditMode), always auto-save to Firestore as a draft (published: false) until explicitly submitted.
  // - On existing drafts (isEditMode && !published), auto-save updates to Firestore.
  // - On already-published posts (isEditMode && published), back up edits to localStorage until Update is clicked.
  useEffect(() => {
    if (!hasLoadedRef.current || fetching || submitting || !user || !profile) return;
    if (!title.trim() && !content.trim() && !excerpt.trim()) return;

    const timer = window.setTimeout(async () => {
      if (localDraftKey && !isEditMode && !draftId) {
        localStorage.setItem(
          localDraftKey,
          JSON.stringify({ title, slug, category, coverImage, excerpt, content, published })
        );
      }

      const shouldAutoSaveToFirestore = !isEditMode || !published;
      if (!shouldAutoSaveToFirestore) {
        if (localDraftKey) {
          localStorage.setItem(
            `${localDraftKey}_edit_${id}`,
            JSON.stringify({ title, slug, category, coverImage, excerpt, content, published })
          );
          setAutoSaveStatus('saved');
          setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }
        return;
      }

      setAutoSaveStatus('saving');
      try {
        if (draftId) {
          const updated = await postService.updatePost(draftId, {
            title: title.trim() || 'Untitled Draft',
            category,
            cover_image: coverImage || OPEN_SOURCE_COVER_IMAGES[0],
            excerpt: excerpt.trim() || 'Draft in progress...',
            content: content || ' ',
            published: false,
          });
          setSlug(updated.slug);
        } else {
          const created = await postService.createPost(
            {
              author_id: user.id,
              title: title.trim() || 'Untitled Draft',
              category,
              cover_image: coverImage || OPEN_SOURCE_COVER_IMAGES[0],
              excerpt: excerpt.trim() || 'Draft in progress...',
              content: content || ' ',
              published: false,
            },
            profile
          );
          setDraftId(created.id);
          setSlug(created.slug);
          if (localDraftKey) localStorage.removeItem(localDraftKey);
        }
        setAutoSaveStatus('saved');
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch {
        setAutoSaveStatus('error');
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    id,
    title,
    slug,
    category,
    coverImage,
    excerpt,
    content,
    published,
    draftId,
    isEditMode,
    fetching,
    submitting,
    user,
    profile,
    localDraftKey,
  ]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setSlug(generateSlug(val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      setToastMessage('You must be signed in to save posts');
      return;
    }

    if (!title.trim() || !content.trim() || !excerpt.trim()) {
      setToastMessage('Please fill in title, excerpt, and article content');
      return;
    }

    setSubmitting(true);
    try {
      const targetId = id || draftId;
      if (targetId) {
        const updated = await postService.updatePost(
          targetId,
          {
            title,
            category,
            cover_image: coverImage || sampleCovers[0],
            excerpt,
            content,
            published,
          }
        );
        if (localDraftKey) localStorage.removeItem(localDraftKey);
        setToastMessage(isEditMode ? 'Post updated successfully' : 'Post saved successfully');
        setTimeout(() => navigate(`/post/${updated.slug}`), 1000);
      } else {
        const created = await postService.createPost(
          {
            author_id: user.id,
            title,
            category,
            cover_image: coverImage || sampleCovers[0],
            excerpt,
            content,
            published,
          },
          profile
        );
        if (localDraftKey) localStorage.removeItem(localDraftKey);
        setToastMessage('Post published successfully');
        setTimeout(() => navigate(`/post/${created.slug}`), 1000);
      }
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to save post');
    } finally {
      setSubmitting(false);
    }
  };

  if (fetching) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-xs text-slate-400">
        Loading post editor...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200/60">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isEditMode ? 'Edit Article' : 'Draft New Article'}
            </h1>
            <p className="text-xs text-slate-500">
              {isEditMode ? 'Update your published or draft story' : 'Write and share your thoughts with the community'}
            </p>
          </div>
        </div>

        {/* Auto-Draft Status + Action Toggle Write/Preview */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200/70 text-[11px] font-medium text-slate-600">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                autoSaveStatus === 'saving'
                  ? 'bg-amber-500 animate-pulse'
                  : autoSaveStatus === 'saved'
                    ? 'bg-emerald-500'
                    : autoSaveStatus === 'error'
                      ? 'bg-rose-500'
                      : 'bg-slate-400'
              }`}
            />
            <span>
              {autoSaveStatus === 'saving'
                ? 'Saving draft...'
                : autoSaveStatus === 'saved' && lastSavedAt
                  ? `Draft saved ${lastSavedAt}`
                  : autoSaveStatus === 'error'
                    ? 'Auto-save failed'
                    : 'Auto-draft on'}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-full text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('write')}
            className={`px-3 py-1 rounded-full transition flex items-center gap-1.5 ${
              activeTab === 'write' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1 rounded-full transition flex items-center gap-1.5 ${
              activeTab === 'preview' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          </div>
        </div>
      </div>

      {activeTab === 'write' ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Article Title
            </label>
            <input
              type="text"
              value={title}
              onChange={e => handleTitleChange(e.target.value)}
              placeholder="e.g. Designing Interfaces People Love"
              required
              className="w-full text-xl sm:text-2xl font-bold px-4 py-3 bg-white border border-slate-200/80 rounded-2xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
            />
            {slug && (
              <p className="text-[11px] text-slate-400 mt-1 font-mono">
                Slug: /post/{slug}
              </p>
            )}
          </div>

          {/* Category & Publication Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as Category)}
                className="w-full text-sm px-4 py-2.5 bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 text-slate-800"
              >
                <option value="Design">Design</option>
                <option value="Technology">Technology</option>
                <option value="Engineering">Engineering</option>
                <option value="Productivity">Productivity</option>
                <option value="Tutorials">Tutorials</option>
                <option value="General">General</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Visibility
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPublished(true)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold transition border ${
                    published
                      ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Publish Now
                </button>
                <button
                  type="button"
                  onClick={() => setPublished(false)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold transition border ${
                    !published
                      ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Save as Draft
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    autoSaveStatus === 'saving'
                      ? 'bg-amber-500 animate-pulse'
                      : autoSaveStatus === 'saved'
                        ? 'bg-emerald-500'
                        : autoSaveStatus === 'error'
                          ? 'bg-rose-500'
                          : 'bg-slate-300'
                  }`}
                />
                <span>
                  {autoSaveStatus === 'saving'
                    ? 'Auto-saving draft...'
                    : autoSaveStatus === 'saved' && lastSavedAt
                      ? `Draft auto-saved at ${lastSavedAt}`
                      : autoSaveStatus === 'error'
                        ? 'Auto-save failed (will retry on edit)'
                        : 'Auto-draft save enabled'}
                </span>
              </p>
            </div>
          </div>

          {/* Cover Image Input + Popup Picker */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Cover Image
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="w-20 h-11 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 hover:opacity-85 transition"
                title="Choose cover image"
              >
                <img
                  src={coverImage || sampleCovers[0]}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              </button>
              <input
                type="url"
                value={coverImage}
                onChange={e => setCoverImage(e.target.value)}
                placeholder="https://picsum.photos/seed/..."
                className="flex-1 text-sm px-4 py-2.5 bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/80 rounded-xl transition shrink-0"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Choose Image</span>
              </button>
            </div>
            {/* Quick Presets */}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[11px] text-slate-400 font-medium">Quick presets:</span>
              {sampleCovers.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCoverImage(url)}
                  className={`w-6 h-6 rounded-md overflow-hidden border ${coverImage === url ? 'ring-2 ring-slate-900' : 'opacity-60 hover:opacity-100'}`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Short Excerpt */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Short Excerpt
            </label>
            <textarea
              value={excerpt}
              onChange={e => setExcerpt(e.target.value)}
              placeholder="A 1-2 sentence summary displayed on card previews..."
              rows={2}
              required
              className="w-full text-sm p-3 bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition"
            />
          </div>

          {/* Main Article Content */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Article Body (Markdown Supported)
            </label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Write your story here... Use # for headings, > for quotes."
              rows={14}
              required
              className="w-full text-sm sm:text-base p-4 bg-white border border-slate-200/80 rounded-2xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-mono transition leading-relaxed"
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200/60">
            <Link
              to="/dashboard"
              className="px-5 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full transition"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : isEditMode ? 'Update Article' : published ? 'Publish Story' : 'Save Draft'}</span>
            </button>
          </div>
        </form>
      ) : (
        /* Live Preview Tab */
        <div className="apple-card p-8 space-y-6">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="px-2.5 py-0.5 bg-slate-900 text-white font-semibold rounded-full text-[11px]">
              {category}
            </span>
            <span>•</span>
            <span>{published ? 'Will be published' : 'Draft'}</span>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-900">
            {title || 'Untitled Story'}
          </h1>

          {coverImage && (
            <div className="h-64 rounded-2xl overflow-hidden bg-slate-100">
              <img src={coverImage} alt="" className="w-full h-full object-cover" />
            </div>
          )}

          <div className="prose text-slate-800 space-y-4">
            {content ? (
              content.split('\n\n').map((p, idx) => <p key={idx}>{p}</p>)
            ) : (
              <p className="text-slate-400 italic">No content written yet...</p>
            )}
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={coverPickerOpen}
        mode="cover"
        currentUrl={coverImage}
        onSelect={(url) => setCoverImage(url)}
        onClose={() => setCoverPickerOpen(false)}
      />
    </div>
  );
};
