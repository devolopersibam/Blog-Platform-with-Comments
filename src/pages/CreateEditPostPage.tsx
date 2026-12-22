import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { OPEN_SOURCE_COVER_IMAGES, normalizeTrustedImageUrl } from '../lib/media';
import {
  loadEncryptedLocalDraft,
  removeEncryptedLocalDraft,
  saveEncryptedLocalDraft,
} from '../lib/offlineDraftCrypto';
import { postService, generateSlug } from '../services/postService';
import { adminService } from '../services/adminService';
import { BLOG_CATEGORIES, Category, CodeBlockCustomColors, CodeBlockStyle, ModerationStatus, PostVisibility } from '../types';
import { getReapplyCooldown } from '../lib/moderation';
import { Toast } from '../components/common/Toast';
import { Modal } from '../components/common/Modal';
import { MediaPickerModal } from '../components/common/MediaPickerModal';
import { LexicalEditor, LexicalContentRenderer, stripMarkdownToPlainText } from '../components/blog/LexicalEditor';
import { ArrowLeft, Save, Eye, EyeOff, PenSquare, Image as ImageIcon, Trash2, AlertTriangle, Clock, LayoutTemplate, BookOpen, ChevronDown, LifeBuoy, Globe, Link2, Lock, WifiOff, ShieldCheck, Copy, Check } from 'lucide-react';

export const CreateEditPostPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = !!id;
  const navigate = useNavigate();
  const { user, profile, isAdmin } = useAuth();

  const [draftId, setDraftId] = useState<string | null>(id || null);
  const [title, setTitle] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [category, setCategory] = useState<Category>('Design');
  const [coverImage, setCoverImage] = useState<string>(OPEN_SOURCE_COVER_IMAGES[0]);
  const [excerpt, setExcerpt] = useState<string>('');
  const [excerptEditorStateJson, setExcerptEditorStateJson] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [editorStateJson, setEditorStateJson] = useState<string>('');
  const [codeBlockStyle, setCodeBlockStyle] = useState<CodeBlockStyle>('obsidian');
  const [codeBlockColors, setCodeBlockColors] = useState<CodeBlockCustomColors | null>(null);
  const [published, setPublished] = useState<boolean>(false);
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [copiedUnlistedLink, setCopiedUnlistedLink] = useState<boolean>(false);
  const [moderationStatus, setModerationStatus] = useState<ModerationStatus>('draft');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [rejectedAt, setRejectedAt] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [guideOpen, setGuideOpen] = useState<boolean>(true);
  const [excerptGuideOpen, setExcerptGuideOpen] = useState<boolean>(false);
  const [desktopFindSlot, setDesktopFindSlot] = useState<HTMLDivElement | null>(null);
  const [coverPickerOpen, setCoverPickerOpen] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [fetching, setFetching] = useState<boolean>(isEditMode);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'offline' | 'error'>('idle');
  const [autoSaveError, setAutoSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [offlineModalOpen, setOfflineModalOpen] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const hasLoadedRef = useRef<boolean>(!isEditMode);
  const lastSyncedContentRef = useRef<string>('');

  // Sample default cover images (open-source, free for commercial use)
  const sampleCovers = OPEN_SOURCE_COVER_IMAGES;
  const localDraftKey = user ? `journal_local_draft_${user.id}` : null;

  useEffect(() => {
    const handleOfflineEvent = () => {
      setIsOffline(true);
      setAutoSaveStatus('offline');
      setOfflineModalOpen(true);
    };
    const handleOnlineEvent = () => {
      setIsOffline(false);
      setOfflineModalOpen(false);
    };
    window.addEventListener('offline', handleOfflineEvent);
    window.addEventListener('online', handleOnlineEvent);
    return () => {
      window.removeEventListener('offline', handleOfflineEvent);
      window.removeEventListener('online', handleOnlineEvent);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (isEditMode && id) {
      const loadPost = async () => {
        setFetching(true);
        try {
          const backupKey = localDraftKey ? `${localDraftKey}_edit_${id}` : null;
          const [post, localBackup] = await Promise.all([
            postService.getPostById(id),
            backupKey && user
              ? loadEncryptedLocalDraft<Record<string, any>>(backupKey, user.id)
              : Promise.resolve(null),
          ]);
          if (!active) return;

          if (post) {
            const postUpdatedMs = new Date(post.updated_at).getTime() || 0;
            const localUpdatedMs = Number(localBackup?.updatedAt || 0);
            const useLocalBackup = Boolean(localBackup && localUpdatedMs > postUpdatedMs);

            setDraftId(post.id);
            setTitle(useLocalBackup ? String(localBackup?.title || post.title) : post.title);
            setSlug(post.slug);
            setCategory((useLocalBackup && localBackup?.category ? localBackup.category : post.category) as Category);
            setCoverImage(useLocalBackup && localBackup?.coverImage ? String(localBackup.coverImage) : post.cover_image);
            setExcerpt(useLocalBackup && localBackup?.excerpt !== undefined ? String(localBackup.excerpt) : post.excerpt);
            setExcerptEditorStateJson(
              useLocalBackup && localBackup?.excerptEditorStateJson !== undefined
                ? String(localBackup.excerptEditorStateJson)
                : post.excerpt_editor_state || ''
            );
            setContent(useLocalBackup && localBackup?.content !== undefined ? String(localBackup.content) : post.content);
            setEditorStateJson(
              useLocalBackup && localBackup?.editorStateJson !== undefined
                ? String(localBackup.editorStateJson)
                : post.editor_state || ''
            );
            setCodeBlockStyle(
              (useLocalBackup && localBackup?.codeBlockStyle ? localBackup.codeBlockStyle : post.code_block_style) ||
                'obsidian'
            );
            setCodeBlockColors(
              useLocalBackup && localBackup?.codeBlockColors !== undefined
                ? localBackup.codeBlockColors
                : post.code_block_colors || null
            );
            setPublished(post.published);
            setVisibility(
              (useLocalBackup && localBackup?.visibility ? localBackup.visibility : post.visibility) || 'public'
            );
            setModerationStatus(post.moderation_status || (post.published ? 'approved' : 'draft'));
            setRejectionReason(post.rejection_reason || '');
            setRejectedAt(post.rejected_at || '');
            if (useLocalBackup) {
              setToastMessage('Restored encrypted offline draft from this device');
            } else {
              lastSyncedContentRef.current = JSON.stringify({
                title: post.title,
                category: post.category,
                coverImage: post.cover_image,
                excerpt: post.excerpt,
                excerptEditorStateJson: post.excerpt_editor_state || '',
                content: post.content,
                editorStateJson: post.editor_state || '',
                codeBlockStyle: post.code_block_style || 'obsidian',
                codeBlockColors: post.code_block_colors || null,
                visibility: post.visibility || 'public',
              });
            }
          } else if (localBackup) {
            setDraftId(id);
            if (localBackup.title) setTitle(String(localBackup.title));
            if (localBackup.slug) setSlug(String(localBackup.slug));
            if (localBackup.category) setCategory(localBackup.category as Category);
            if (localBackup.coverImage) setCoverImage(String(localBackup.coverImage));
            if (localBackup.excerpt) setExcerpt(String(localBackup.excerpt));
            if (localBackup.excerptEditorStateJson) setExcerptEditorStateJson(String(localBackup.excerptEditorStateJson));
            if (localBackup.content) setContent(String(localBackup.content));
            if (localBackup.editorStateJson) setEditorStateJson(String(localBackup.editorStateJson));
            if (localBackup.codeBlockStyle) setCodeBlockStyle(localBackup.codeBlockStyle as CodeBlockStyle);
            if (localBackup.codeBlockColors) setCodeBlockColors(localBackup.codeBlockColors);
            if (localBackup.visibility) setVisibility(localBackup.visibility as PostVisibility);
            setToastMessage('Loaded encrypted offline draft');
          } else {
            setToastMessage('Post not found');
          }
        } catch (err: any) {
          if (active) setToastMessage(err.message || 'Error loading post');
        } finally {
          if (active) {
            hasLoadedRef.current = true;
            setFetching(false);
          }
        }
      };
      void loadPost();
    } else if (localDraftKey && user) {
      void (async () => {
        const saved = await loadEncryptedLocalDraft<Record<string, any>>(localDraftKey, user.id);
        if (!active) return;
        if (saved) {
          if (saved.title) setTitle(String(saved.title));
          if (saved.slug) setSlug(String(saved.slug));
          if (saved.category) setCategory(saved.category as Category);
          if (saved.coverImage) setCoverImage(String(saved.coverImage));
          if (saved.excerpt) setExcerpt(String(saved.excerpt));
          if (saved.excerptEditorStateJson) setExcerptEditorStateJson(String(saved.excerptEditorStateJson));
          if (saved.content) setContent(String(saved.content));
          if (saved.editorStateJson) setEditorStateJson(String(saved.editorStateJson));
          if (saved.codeBlockStyle) setCodeBlockStyle(saved.codeBlockStyle as CodeBlockStyle);
          if (saved.codeBlockColors) setCodeBlockColors(saved.codeBlockColors);
          if (typeof saved.published === 'boolean') setPublished(saved.published);
          if (saved.visibility) setVisibility(saved.visibility as PostVisibility);
        }
        hasLoadedRef.current = true;
      })();
    }
    return () => {
      active = false;
    };
  }, [id, isEditMode, localDraftKey, user]);

  // Auto-save drafts:
  // 1) Immediately back up to localStorage so no keystrokes are lost.
  // 2) Debounced (1.5s) sync to Firestore as a draft (published: false) for new posts and drafts.
  // 3) Re-sync automatically when coming back online.
  useEffect(() => {
    if (!hasLoadedRef.current || fetching || submitting || !user || !profile) return;
    if (!title.trim() && !content.trim() && !excerpt.trim()) return;

    const currentSnapshot = JSON.stringify({
      title,
      category,
      coverImage,
      excerpt,
      excerptEditorStateJson,
      content,
      editorStateJson,
      codeBlockStyle,
      codeBlockColors,
      visibility,
    });
    if (currentSnapshot === lastSyncedContentRef.current) return;

    const backupKey = isEditMode && id ? `${localDraftKey}_edit_${id}` : localDraftKey;
    if (backupKey && user) {
      void saveEncryptedLocalDraft(backupKey, user.id, {
        title,
        slug,
        category,
        coverImage,
        excerpt,
        excerptEditorStateJson,
        content,
        editorStateJson,
        codeBlockStyle,
        codeBlockColors,
        visibility,
        published,
        updatedAt: Date.now(),
      });
    }

    const syncDraft = async (fromReconnect = false) => {
      // For already-published posts, keep edits local until Update Article is clicked.
      if (isEditMode && published) {
        lastSyncedContentRef.current = currentSnapshot;
        setAutoSaveError(null);
        setAutoSaveStatus('saved');
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        return;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setAutoSaveStatus('offline');
        return;
      }

      setAutoSaveStatus('saving');
      setAutoSaveError(null);
      try {
        if (draftId) {
          const updated = await postService.updatePost(draftId, {
            title: title.trim() || 'Untitled Draft',
            category,
            cover_image: coverImage || OPEN_SOURCE_COVER_IMAGES[0],
            excerpt: excerpt.trim() || 'Draft in progress...',
            excerpt_editor_state: excerptEditorStateJson || '',
            content: content || ' ',
            editor_state: editorStateJson || '',
            code_block_style: codeBlockStyle,
            code_block_colors: codeBlockColors,
            visibility,
            published: false,
            moderation_status: moderationStatus === 'rejected' ? 'rejected' : 'draft',
          });
          setSlug(updated.slug);
          if (backupKey) removeEncryptedLocalDraft(backupKey);
        } else {
          const created = await postService.createPost(
            {
              author_id: user.id,
              title: title.trim() || 'Untitled Draft',
              category,
              cover_image: coverImage || OPEN_SOURCE_COVER_IMAGES[0],
              excerpt: excerpt.trim() || 'Draft in progress...',
              excerpt_editor_state: excerptEditorStateJson || '',
              content: content || ' ',
              editor_state: editorStateJson || '',
              code_block_style: codeBlockStyle,
              code_block_colors: codeBlockColors,
              visibility,
              published: false,
              moderation_status: 'draft',
            },
            profile
          );
          setDraftId(created.id);
          setSlug(created.slug);
          window.history.replaceState(null, '', `/edit-post/${created.id}`);
          if (localDraftKey) removeEncryptedLocalDraft(localDraftKey);
        }
        lastSyncedContentRef.current = currentSnapshot;
        setAutoSaveStatus('saved');
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (fromReconnect) {
          setToastMessage('Connected to internet — draft synced to cloud database');
        }
      } catch (err) {
        console.error('Auto-draft sync error:', err);
        setAutoSaveError(err instanceof Error ? err.message : 'Cloud sync failed');
        setAutoSaveStatus('error');
      }
    };

    const timer = window.setTimeout(() => {
      void syncDraft(false);
    }, 1500);

    const handleOnline = () => {
      void syncDraft(true);
    };
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', handleOnline);
    };
  }, [
    id,
    title,
    slug,
    category,
    coverImage,
    excerpt,
    excerptEditorStateJson,
    content,
    editorStateJson,
    published,
    moderationStatus,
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

    if (profile.blocked) {
      setToastMessage(`Your account is blocked: ${profile.blocked_reason || 'Policy violation'}`);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setOfflineModalOpen(true);
      setToastMessage('You are offline — draft encrypted locally and will sync once connected');
      return;
    }

    if (!title.trim() || !content.trim() || !excerpt.trim()) {
      setToastMessage('Please fill in title, excerpt, and article content');
      return;
    }

    let normalizedCover = coverImage.trim();
    if (normalizedCover) {
      const trusted = normalizeTrustedImageUrl(normalizedCover);
      if (!trusted) {
        setToastMessage('Cover image link must be from a trusted drive (Google, Microsoft, Apple, Jio, Zoho) or Unsplash/Picsum.');
        return;
      }
      normalizedCover = trusted;
    }

    const reapplyCooldown = getReapplyCooldown(rejectedAt);
    if (moderationStatus === 'rejected' && !isAdmin && reapplyCooldown.isLocked) {
      setToastMessage(`You can reapply to publish in ${reapplyCooldown.remainingLabel}.`);
      return;
    }

    setSubmitting(true);
    try {
      const settings = await adminService.getPlatformSettings();
      const needsApproval = settings.require_post_approval && !isAdmin;
      const nextPublished = !needsApproval;
      const nextModerationStatus = needsApproval ? 'pending' : 'approved';

      const targetId = id || draftId;
      if (targetId) {
        const updated = await postService.updatePost(
          targetId,
          {
            title,
            category,
            cover_image: normalizedCover || sampleCovers[0],
            excerpt,
            excerpt_editor_state: excerptEditorStateJson || '',
            content,
            editor_state: editorStateJson || '',
            code_block_style: codeBlockStyle,
            code_block_colors: codeBlockColors,
            visibility,
            published: nextPublished,
            moderation_status: nextModerationStatus,
            rejection_reason: '',
            rejected_at: '',
          }
        );
        if (localDraftKey) {
          localStorage.removeItem(localDraftKey);
          if (id) localStorage.removeItem(`${localDraftKey}_edit_${id}`);
        }
        setPublished(nextPublished);
        setToastMessage(
          needsApproval
            ? 'Submitted for admin approval — it will publish once accepted.'
            : isEditMode && published
              ? 'Post updated successfully'
              : 'Post published successfully'
        );
        setTimeout(() => navigate(needsApproval ? '/dashboard' : `/post/${updated.slug}`), 1000);
      } else {
        const created = await postService.createPost(
          {
            author_id: user.id,
            title,
            category,
            cover_image: normalizedCover || sampleCovers[0],
            excerpt,
            excerpt_editor_state: excerptEditorStateJson || '',
            content,
            editor_state: editorStateJson || '',
            code_block_style: codeBlockStyle,
            code_block_colors: codeBlockColors,
            visibility,
            published: nextPublished,
            moderation_status: nextModerationStatus,
          },
          profile
        );
        if (localDraftKey) localStorage.removeItem(localDraftKey);
        setPublished(nextPublished);
        setToastMessage(
          needsApproval
            ? 'Submitted for admin approval — it will publish once accepted.'
            : 'Post published successfully'
        );
        setTimeout(() => navigate(needsApproval ? '/dashboard' : `/post/${created.slug}`), 1000);
      }
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to save post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDraft = async () => {
    hasLoadedRef.current = false;
    setSubmitting(true);
    try {
      const targetId = draftId || id;
      if (targetId) {
        await postService.deletePost(targetId);
      }
      if (localDraftKey) {
        localStorage.removeItem(localDraftKey);
        if (id) localStorage.removeItem(`${localDraftKey}_edit_${id}`);
      }
      setToastMessage('Draft deleted');
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (err: any) {
      hasLoadedRef.current = true;
      setToastMessage(err.message || 'Failed to delete draft');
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
    <div>
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <Modal
        isOpen={deleteModalOpen}
        title="Delete Draft?"
        description="Are you sure you want to permanently delete this draft? This action cannot be undone."
        confirmLabel="Delete Draft"
        isDangerous={true}
        onConfirm={() => void handleDeleteDraft()}
        onClose={() => setDeleteModalOpen(false)}
      />

      {offlineModalOpen &&
        isOffline &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 journal-backdrop-enter"
            onClick={() => setOfflineModalOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200/90 shadow-xl p-5 sm:p-6 space-y-4 journal-modal-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-700 shrink-0">
                  <WifiOff className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900">
                    Connect to the internet to sync
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Your device is offline. Article edits are encrypted locally on this device and will automatically save as a cloud draft as soon as you reconnect.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>AES-GCM encrypted local backup active</span>
              </div>

              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setOfflineModalOpen(false)}
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors cursor-pointer"
                >
                  Continue Editing Offline
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Width Top Header Band with Visible Cover Image & Bottom Blur Blend */}
      <div
        className={`relative w-full overflow-hidden ${
          coverImage && coverImage !== sampleCovers[0]
            ? 'bg-[#f5f5f7]'
            : 'border-b border-slate-200/70 bg-white'
        }`}
      >
        {coverImage && coverImage !== sampleCovers[0] && (
          <>
            <img
              src={coverImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-[2px] scale-105 opacity-80 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 via-white/45 to-[#f5f5f7]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#f5f5f7] via-[#f5f5f7]/80 to-transparent backdrop-blur-[4px]"
            />
          </>
        )}

        <div
          className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${
            coverImage && coverImage !== sampleCovers[0] ? 'pt-5 pb-10 sm:pt-7 sm:pb-14' : 'py-4 sm:py-6'
          }`}
        >
        <div className="w-full sm:w-auto flex items-center gap-3 rounded-2xl bg-white/75 backdrop-blur-md px-3.5 py-2.5 border border-white/70 shadow-2xs">
          <Link
            to="/dashboard"
            aria-label="Back to Dashboard"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 truncate">
              {isEditMode ? 'Edit Article' : 'Draft New Article'}
            </h1>
            <p className="text-xs text-slate-600 truncate">
              {isEditMode ? 'Update your published or draft story' : 'Write and share your thoughts with the community'}
            </p>
          </div>
        </div>

        {/* Auto-Draft Status + Action Toggle Write/Preview */}
        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-slate-200/80 text-[11px] font-medium text-slate-600">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                autoSaveStatus === 'saving'
                  ? 'bg-amber-500'
                  : autoSaveStatus === 'saved'
                    ? 'bg-emerald-500'
                    : autoSaveStatus === 'error'
                      ? 'bg-rose-500'
                      : 'bg-slate-400'
              }`}
            />
            <span className="truncate max-w-[130px] sm:max-w-none">
              {autoSaveStatus === 'saving'
                ? 'Saving draft...'
                : autoSaveStatus === 'saved' && lastSavedAt
                  ? `Saved ${lastSavedAt}`
                  : autoSaveStatus === 'offline'
                    ? 'Offline — local'
                    : autoSaveStatus === 'error'
                      ? 'Sync failed'
                      : 'Auto-draft'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/help"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-slate-200/80 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-slate-600" />
              <span>Help</span>
            </Link>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('write')}
                className={`px-3 py-1 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'write' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenSquare className="w-3.5 h-3.5" />
                <span>Write</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'preview' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>

      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
          coverImage && coverImage !== sampleCovers[0] ? 'pt-2 pb-10' : 'py-8'
        }`}
      >
      {moderationStatus === 'rejected' && (
        <div className="mb-6 p-4 rounded-2xl border border-rose-200 bg-rose-50/80 space-y-1.5">
          <div className="flex items-center gap-2 text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold">Article Rejected by Admin</span>
          </div>
          <p className="text-sm text-rose-900">
            <span className="font-semibold">Reason:</span>{' '}
            {rejectionReason || 'Does not meet editorial guidelines.'}
          </p>
          {!isAdmin && (
            <p className="text-xs text-rose-700">
              {getReapplyCooldown(rejectedAt).isLocked
                ? `You can reapply to publish in ${getReapplyCooldown(rejectedAt).remainingLabel}${
                    getReapplyCooldown(rejectedAt).unlockAt
                      ? ` (after ${getReapplyCooldown(rejectedAt).unlockAt!.toLocaleString()})`
                      : ''
                  }. Edits made now are auto-saved as your draft.`
                : 'Your 24-hour cooldown is complete. Update your article and click "Reapply to Publish".'}
            </p>
          )}
        </div>
      )}

      {activeTab === 'write' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <form onSubmit={handleSubmit} className="lg:col-span-8 order-1 space-y-5 sm:space-y-6">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Article Title
            </label>
            <input
              type="text"
              value={title}
              onChange={e => handleTitleChange(e.target.value)}
              placeholder="e.g. Designing Interfaces People Love"
              required
              className="w-full text-lg sm:text-2xl font-semibold px-4 py-3 bg-white border border-slate-200/80 rounded-2xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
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
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as Category)}
                className="w-full text-sm px-4 py-2.5 bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 text-slate-800"
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Auto-Draft Status
              </label>
              <div className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center gap-2 text-xs text-slate-600">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    autoSaveStatus === 'saving'
                      ? 'bg-amber-500'
                      : autoSaveStatus === 'saved'
                        ? 'bg-emerald-500'
                        : autoSaveStatus === 'offline'
                          ? 'bg-amber-500'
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
                      : autoSaveStatus === 'offline'
                        ? 'Offline — saved locally, will sync when online'
                        : autoSaveStatus === 'error'
                          ? `Saved locally (${autoSaveError || 'cloud sync failed'})`
                          : 'Drafts save automatically as you write'}
                </span>
              </div>
            </div>
          </div>

          {/* Article Visibility (Public / Unlisted / Private) */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600">
              Visibility
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'public', label: 'Public', icon: Globe },
                  { id: 'unlisted', label: 'Unlisted', icon: Link2 },
                  { id: 'private', label: 'Private', icon: Lock },
                ] as Array<{ id: PostVisibility; label: string; icon: typeof Globe }>
              ).map(({ id: visId, label, icon: Icon }) => {
                const active = visibility === visId;
                return (
                  <button
                    key={visId}
                    type="button"
                    onClick={() => setVisibility(visId)}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500">
              {visibility === 'public'
                ? 'Public: Visible on Home, Explore, search results, your author page, and sitemap.'
                : visibility === 'unlisted'
                  ? 'Unlisted: Hidden from Home, Explore, search, author page, sitemap, and Admin Panel — anyone with the direct link can read it.'
                  : 'Private: Only you can view this article — hidden from everyone else, including admins.'}
            </p>
            {visibility === 'unlisted' && (() => {
              const targetSegment = slug || draftId;
              const unlistedUrl =
                typeof window !== 'undefined' && targetSegment
                  ? `${window.location.origin}/post/${targetSegment}`
                  : '';

              const handleCopyUnlisted = async () => {
                if (!unlistedUrl) return;
                try {
                  await navigator.clipboard.writeText(unlistedUrl);
                  setCopiedUnlistedLink(true);
                  setToastMessage('Unlisted link copied to clipboard');
                  window.setTimeout(() => setCopiedUnlistedLink(false), 2000);
                } catch {
                  setToastMessage('Could not copy link');
                }
              };

              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] font-medium text-slate-500">
                      Direct Share Link
                    </span>
                    <p className="text-xs font-mono text-slate-800 truncate mt-0.5">
                      {unlistedUrl || 'Add a title or save draft to generate link'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!unlistedUrl}
                    onClick={() => void handleCopyUnlisted()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 transition-colors disabled:opacity-40 shrink-0 cursor-pointer"
                  >
                    {copiedUnlistedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-600" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })()}
          </div>

          {/* Cover Image Input + Popup Picker */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cover Image
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="w-full h-36 sm:w-20 sm:h-11 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 hover:opacity-85 transition-opacity cursor-pointer"
                data-tooltip="Choose cover image"
                aria-label="Choose cover image"
              >
                <img
                  src={coverImage || sampleCovers[0]}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              </button>
              <input
                type={coverImage.includes('images.unsplash.com') ? 'text' : 'url'}
                value={coverImage.includes('images.unsplash.com') ? 'Image by unsplash' : coverImage}
                readOnly={coverImage.includes('images.unsplash.com')}
                onChange={e => setCoverImage(e.target.value)}
                placeholder="https://picsum.photos/seed/..."
                className={`flex-1 text-sm px-4 py-2.5 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${
                  coverImage.includes('images.unsplash.com')
                    ? 'bg-slate-50 text-slate-600 font-medium cursor-default'
                    : 'bg-white'
                }`}
              />
              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/80 rounded-xl transition-colors shrink-0 cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Choose Image</span>
              </button>
            </div>
          </div>

          {/* Short Excerpt (Lexical Rich-Text Editor + Writer Guide) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-medium text-slate-600">
                Short Excerpt
              </label>
              <button
                type="button"
                onClick={() => setExcerptGuideOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-slate-700" />
                <span>Writer Guide</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    excerptGuideOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {excerptGuideOpen && (
              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-slate-700 space-y-1.5">
                <p className="font-semibold text-slate-900">
                  How to write a strong Short Excerpt
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 leading-relaxed">
                  <li>
                    <span className="font-medium text-slate-800">Keep it concise (1–2 sentences):</span> Summarize the core takeaway or hook without repeating your title.
                  </li>
                  <li>
                    <span className="font-medium text-slate-800">Full formatting supported:</span> Use bold, italic, Google Fonts, colors, links, or switch to Markdown mode just like the main Article Body.
                  </li>
                  <li>
                    <span className="font-medium text-slate-800">Where readers see it:</span> Shown as a clean summary on Explore cards &amp; link previews, and rendered with your rich formatting right above the cover image on the article page.
                  </li>
                </ul>
              </div>
            )}

            <LexicalEditor
              value={excerpt}
              editorStateJson={excerptEditorStateJson}
              onChange={setExcerpt}
              onEditorStateChange={setExcerptEditorStateJson}
              minHeightClassName="min-h-[120px]"
              markdownRows={4}
              placeholder="Write a 1–2 sentence summary... Supports bold, italic, Google Fonts, colors, links & Markdown."
            />
          </div>

          {/* Main Article Content (Meta Lexical Rich-Text Editor) */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Article Body
            </label>
            <LexicalEditor
              value={content}
              editorStateJson={editorStateJson}
              codeBlockStyle={codeBlockStyle}
              codeBlockColors={codeBlockColors}
              onChange={setContent}
              onEditorStateChange={setEditorStateJson}
              onCodeBlockStyleChange={setCodeBlockStyle}
              onCodeBlockColorsChange={setCodeBlockColors}
              findReplaceContainer={desktopFindSlot}
              placeholder="Write your story here... Type # for headings, > for quotes, or use the toolbar above."
            />
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-200/60">
            {!published && (draftId || title.trim() || content.trim() || excerpt.trim()) && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setDeleteModalOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Draft</span>
              </button>
            )}
            <Link
              to="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || (moderationStatus === 'rejected' && !isAdmin && getReapplyCooldown(rejectedAt).isLocked)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {moderationStatus === 'rejected' && !isAdmin && getReapplyCooldown(rejectedAt).isLocked ? (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Reapply in {getReapplyCooldown(rejectedAt).remainingLabel}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Publishing...'
                      : moderationStatus === 'rejected' && !isAdmin
                        ? 'Reapply to Publish'
                        : isEditMode && published
                          ? 'Update Article'
                          : 'Publish Story'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Desktop Sidebar / Mobile Bottom Collapsible Template Placement Guide */}
        <aside className="lg:col-span-4 order-2 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <LayoutTemplate className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 truncate">
                    Layout Guide
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    Where each field appears
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen((prev) => !prev)}
                aria-expanded={guideOpen}
                aria-label={guideOpen ? 'Hide layout guide' : 'Show layout guide'}
                data-tooltip={guideOpen ? 'Hide layout guide' : 'Show layout guide'}
                className="w-9 h-9 rounded-full border border-slate-200/90 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 shrink-0 motion-reduce:transition-none"
              >
                {guideOpen ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                guideOpen ? 'grid-rows-[1fr] opacity-100 mt-4 pt-4 border-t border-slate-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden space-y-4">
                {/* Live Mini Explore Card Template */}
                <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
                  <div className="relative h-28 bg-slate-100">
                    <img
                      src={coverImage || sampleCovers[0]}
                      alt="Template cover preview"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[11px] font-semibold text-slate-900 shadow-2xs">
                      1. {category}
                    </span>
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-slate-900/75 text-[11px] font-medium text-white">
                      2. Cover Image
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <p className="text-[11px] text-slate-400">Date • Read time</p>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                      3. {title.trim() || 'Article Title appears here'}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-2 rounded-lg bg-amber-50/70 border border-amber-200/60 px-2 py-1">
                      4. {stripMarkdownToPlainText(excerpt) || 'Short Excerpt text appears here on Explore before opening the post.'}
                    </p>
                  </div>
                </div>

                {/* Field Mapping Legend */}
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="font-semibold text-slate-900">1. Category</p>
                    <p className="text-slate-500 mt-0.5">Top-left badge on Explore &amp; filter pills.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="font-semibold text-slate-900">2. Cover Image</p>
                    <p className="text-slate-500 mt-0.5">Explore card, link previews, &amp; article top.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="font-semibold text-slate-900">3. Article Title</p>
                    <p className="text-slate-500 mt-0.5">Main headline on Explore cards &amp; article header.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/70">
                    <p className="font-semibold text-slate-900">4. Short Excerpt</p>
                    <p className="text-slate-600 mt-0.5">Summary shown on Explore cards &amp; above the article cover.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="font-semibold text-slate-900">5. Article Body (Lexical)</p>
                    <p className="text-slate-500 mt-0.5">Full story, Google Fonts &amp; media shown after opening.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div ref={setDesktopFindSlot} className="hidden lg:block" />
        </aside>
        </div>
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

          <h1 className="text-3xl font-semibold text-slate-900">
            {title || 'Untitled Story'}
          </h1>

          {excerpt.trim() && (
            <LexicalContentRenderer
              content={excerpt}
              editorStateJson={excerptEditorStateJson}
              className="text-base sm:text-lg leading-relaxed text-slate-600"
            />
          )}

          {coverImage && (
            <div className="h-64 rounded-2xl overflow-hidden bg-slate-100">
              <img src={coverImage} alt="" className="w-full h-full object-cover" />
            </div>
          )}

          <div className="prose text-slate-800 space-y-4">
            {content ? (
              <LexicalContentRenderer
                content={content}
                editorStateJson={editorStateJson}
                codeBlockStyle={codeBlockStyle}
                codeBlockColors={codeBlockColors}
              />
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
    </div>
  );
};
