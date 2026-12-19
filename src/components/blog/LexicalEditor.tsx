import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { HeadingNode, QuoteNode, $createHeadingNode, $createQuoteNode, $isHeadingNode } from '@lexical/rich-text';
import { ListNode, ListItemNode, INSERT_UNORDERED_LIST_COMMAND, INSERT_ORDERED_LIST_COMMAND, REMOVE_LIST_COMMAND, $isListNode } from '@lexical/list';
import { CodeNode, CodeHighlightNode, $createCodeNode } from '@lexical/code';
import { LinkNode, AutoLinkNode, TOGGLE_LINK_COMMAND, $createLinkNode, $isLinkNode } from '@lexical/link';
import { $convertFromMarkdownString, $convertToMarkdownString, TRANSFORMERS } from '@lexical/markdown';
import { ImageNode, $createImageNode, IMAGE_TRANSFORMER } from './LexicalImageNode';
import { parseGoogleDriveImageUrl } from '../../lib/media';
import { $setBlocksType } from '@lexical/selection';
import { $findMatchingParent, $getNearestNodeOfType, mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_CRITICAL,
  EditorState,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import {
  AlignLeft,
  Bold,
  Code,
  ExternalLink,
  FileCode,
  Globe,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Mail,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';

const EDITOR_TRANSFORMERS = [IMAGE_TRANSFORMER, ...TRANSFORMERS];

interface LexicalEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
}

const isSafeLinkUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
};

const editorTheme = {
  paragraph: 'mb-3 leading-relaxed text-slate-800',
  heading: {
    h1: 'text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 mt-6 mb-3',
    h2: 'text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 mt-5 mb-2.5',
    h3: 'text-lg font-semibold text-slate-900 mt-4 mb-2',
  },
  quote: 'border-l-2 border-slate-300 pl-4 italic text-slate-600 my-4',
  list: {
    ul: 'list-disc pl-6 mb-3 space-y-1 text-slate-800',
    ol: 'list-decimal pl-6 mb-3 space-y-1 text-slate-800',
    listitem: 'leading-relaxed',
  },
  code: 'block bg-slate-900 text-slate-100 font-mono text-xs sm:text-sm p-4 rounded-xl my-4 overflow-x-auto',
  link: 'text-blue-600 underline hover:text-blue-700',
  text: {
    bold: 'font-semibold text-slate-900',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
    code: 'font-mono text-[0.875em] bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded-md',
  },
};

const ToolbarPlugin: React.FC = () => {
  const [editor] = useLexicalComposerContext();
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [blockType, setBlockType] = useState<string>('paragraph');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isCode, setIsCode] = useState(false);
  const [isLink, setIsLink] = useState(false);
  const [linkPopupOpen, setLinkPopupOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [editingExistingLink, setEditingExistingLink] = useState(false);

  const [imagePopupOpen, setImagePopupOpen] = useState(false);
  const [driveLinkInput, setDriveLinkInput] = useState('');
  const [imageAltInput, setImageAltInput] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);

  const parsedDrivePreview = parseGoogleDriveImageUrl(driveLinkInput);
  const [drivePreviewUrl, setDrivePreviewUrl] = useState<string>('');
  const [drivePreviewStatus, setDrivePreviewStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [driveFallbackIndex, setDriveFallbackIndex] = useState<number>(0);

  const parsedLinkPreview = (() => {
    const trimmed = linkUrl.trim();
    if (!trimmed || !isSafeLinkUrl(trimmed)) return null;
    try {
      const parsed = new URL(trimmed);
      const isMailto = parsed.protocol === 'mailto:';
      const domain = isMailto ? parsed.pathname : parsed.hostname;
      return {
        href: parsed.href,
        isMailto,
        domain,
        displayTitle: linkText.trim() || (isMailto ? parsed.pathname : `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`),
        faviconUrl: !isMailto && parsed.hostname
          ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`
          : null,
      };
    } catch {
      return null;
    }
  })();

  const updateToolbar = useCallback(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;

    setIsBold(selection.hasFormat('bold'));
    setIsItalic(selection.hasFormat('italic'));
    setIsUnderline(selection.hasFormat('underline'));
    setIsStrikethrough(selection.hasFormat('strikethrough'));
    setIsCode(selection.hasFormat('code'));

    const anchorNode = selection.anchor.getNode();
    let element =
      anchorNode.getKey() === 'root'
        ? anchorNode
        : $findMatchingParent(anchorNode, (e) => {
            const parent = e.getParent();
            return parent !== null && $isRootOrShadowRoot(parent);
          });

    if (element === null) {
      element = anchorNode.getTopLevelElementOrThrow();
    }

    const parent = anchorNode.getParent();
    setIsLink($isLinkNode(parent) || $isLinkNode(anchorNode));

    if ($isListNode(element)) {
      const parentList = $getNearestNodeOfType<ListNode>(anchorNode, ListNode);
      const type = parentList ? parentList.getListType() : element.getListType();
      setBlockType(type);
    } else {
      const type = $isHeadingNode(element) ? element.getTag() : element.getType();
      setBlockType(type);
    }
  }, []);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          updateToolbar();
        });
      }),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          updateToolbar();
          return false;
        },
        COMMAND_PRIORITY_CRITICAL
      ),
      editor.registerCommand(
        CAN_UNDO_COMMAND,
        (payload) => {
          setCanUndo(payload);
          return false;
        },
        COMMAND_PRIORITY_CRITICAL
      ),
      editor.registerCommand(
        CAN_REDO_COMMAND,
        (payload) => {
          setCanRedo(payload);
          return false;
        },
        COMMAND_PRIORITY_CRITICAL
      )
    );
  }, [editor, updateToolbar]);

  const setParagraph = () => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createParagraphNode());
      }
    });
  };

  const setHeading = (tag: 'h1' | 'h2' | 'h3') => {
    if (blockType === tag) {
      setParagraph();
      return;
    }
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createHeadingNode(tag));
      }
    });
  };

  const toggleQuote = () => {
    if (blockType === 'quote') {
      setParagraph();
      return;
    }
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createQuoteNode());
      }
    });
  };

  const toggleCodeBlock = () => {
    if (blockType === 'code') {
      setParagraph();
      return;
    }
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createCodeNode());
      }
    });
  };

  const toggleBulletList = () => {
    if (blockType === 'bullet') {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    }
  };

  const toggleNumberedList = () => {
    if (blockType === 'number') {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    }
  };

  const openLinkPopup = () => {
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        const anchorNode = selection.anchor.getNode();
        const parent = anchorNode.getParent();
        const existingLink = $isLinkNode(parent)
          ? parent
          : $isLinkNode(anchorNode)
            ? anchorNode
            : null;

        if (existingLink) {
          setEditingExistingLink(true);
          setLinkText(existingLink.getTextContent());
          setLinkUrl(existingLink.getURL());
        } else {
          setEditingExistingLink(false);
          setLinkText(selection.getTextContent());
          setLinkUrl('');
        }
      } else {
        setEditingExistingLink(false);
        setLinkText('');
        setLinkUrl('');
      }
    });
    setLinkError(null);
    setLinkPopupOpen(true);
  };

  const handleApplyLink = () => {
    const trimmedUrl = linkUrl.trim();
    if (!trimmedUrl) {
      setLinkError('Please enter a link URL');
      return;
    }
    if (!isSafeLinkUrl(trimmedUrl)) {
      setLinkError('Use a valid http://, https://, or mailto: URL');
      return;
    }

    const displayText = linkText.trim() || trimmedUrl;

    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        const anchorNode = selection.anchor.getNode();
        const parent = anchorNode.getParent();
        const existingLink = $isLinkNode(parent)
          ? parent
          : $isLinkNode(anchorNode)
            ? anchorNode
            : null;

        if (existingLink) {
          existingLink.setURL(trimmedUrl);
          if (displayText !== existingLink.getTextContent()) {
            existingLink.clear();
            existingLink.append($createTextNode(displayText));
          }
          return;
        }

        const linkNode = $createLinkNode(trimmedUrl);
        linkNode.append($createTextNode(displayText));
        selection.insertNodes([linkNode]);
      } else {
        const root = $getRoot();
        const paragraph = $createParagraphNode();
        const linkNode = $createLinkNode(trimmedUrl);
        linkNode.append($createTextNode(displayText));
        paragraph.append(linkNode);
        root.append(paragraph);
      }
    });

    setLinkPopupOpen(false);
    setLinkError(null);
  };

  const handleRemoveLink = () => {
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
    setLinkPopupOpen(false);
    setLinkError(null);
  };

  const openImagePopup = () => {
    setDriveLinkInput('');
    setImageAltInput('');
    setImageError(null);
    setDrivePreviewUrl('');
    setDrivePreviewStatus('idle');
    setDriveFallbackIndex(0);
    setImagePopupOpen(true);
  };

  const handleDriveLinkChange = (val: string) => {
    setDriveLinkInput(val);
    setImageError(null);
    const trimmed = val.trim();
    if (!trimmed) {
      setDrivePreviewUrl('');
      setDrivePreviewStatus('idle');
      setDriveFallbackIndex(0);
      return;
    }
    const parsed = parseGoogleDriveImageUrl(trimmed);
    if (!parsed) {
      setDrivePreviewUrl('');
      setDrivePreviewStatus('error');
      setImageError('Only Google Drive image links (drive.google.com) are allowed.');
      return;
    }
    setDriveFallbackIndex(0);
    setDrivePreviewUrl(parsed.directUrl);
    setDrivePreviewStatus('loading');
  };

  const handleDriveImageError = () => {
    if (!parsedDrivePreview) {
      setDrivePreviewStatus('error');
      return;
    }
    const fallbacks = [
      `https://lh3.googleusercontent.com/d/${parsedDrivePreview.fileId}`,
      `https://drive.google.com/thumbnail?id=${parsedDrivePreview.fileId}&sz=w1600`,
      `https://drive.google.com/uc?export=view&id=${parsedDrivePreview.fileId}`,
    ];
    const nextIdx = driveFallbackIndex + 1;
    if (nextIdx < fallbacks.length) {
      setDriveFallbackIndex(nextIdx);
      setDrivePreviewUrl(fallbacks[nextIdx]);
      setDrivePreviewStatus('loading');
    } else {
      setDrivePreviewStatus('error');
      setImageError('Could not load preview. Make sure the Google Drive file is shared as "Anyone with the link".');
    }
  };

  const handleInsertDriveImage = () => {
    if (!parsedDrivePreview || drivePreviewStatus !== 'loaded' || !drivePreviewUrl) {
      if (!parsedDrivePreview) {
        setImageError('Only Google Drive image links (drive.google.com) are allowed.');
      } else if (drivePreviewStatus === 'loading') {
        setImageError('Please wait for the Google Drive image preview to finish loading.');
      }
      return;
    }

    const altText = imageAltInput.trim();
    editor.update(() => {
      const selection = $getSelection();
      const imageNode = $createImageNode({
        src: drivePreviewUrl,
        altText,
      });
      if ($isRangeSelection(selection)) {
        selection.insertNodes([imageNode]);
      } else {
        const root = $getRoot();
        const paragraph = $createParagraphNode();
        paragraph.append(imageNode);
        root.append(paragraph);
      }
    });

    setImagePopupOpen(false);
    setDriveLinkInput('');
    setImageAltInput('');
    setImageError(null);
    setDrivePreviewUrl('');
    setDrivePreviewStatus('idle');
    setDriveFallbackIndex(0);
  };

  const btnClass = (active = false, disabled = false) =>
    `p-2 rounded-lg transition-colors ${
      disabled
        ? 'text-slate-300 cursor-not-allowed'
        : active
          ? 'bg-slate-900 text-white'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 border-b border-slate-200/80 bg-slate-50/70 rounded-t-2xl">
      <button
        type="button"
        disabled={!canUndo}
        onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
        className={btnClass(false, !canUndo)}
        title="Undo"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        disabled={!canRedo}
        onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
        className={btnClass(false, !canRedo)}
        title="Redo"
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-slate-200 mx-1" />

      <button
        type="button"
        onClick={setParagraph}
        className={btnClass(blockType === 'paragraph')}
        title="Paragraph"
      >
        <Pilcrow className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setHeading('h1')}
        className={btnClass(blockType === 'h1')}
        title="Heading 1"
      >
        <Heading1 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setHeading('h2')}
        className={btnClass(blockType === 'h2')}
        title="Heading 2"
      >
        <Heading2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setHeading('h3')}
        className={btnClass(blockType === 'h3')}
        title="Heading 3"
      >
        <Heading3 className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-slate-200 mx-1" />

      <button
        type="button"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
        className={btnClass(isBold)}
        title="Bold"
      >
        <Bold className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
        className={btnClass(isItalic)}
        title="Italic"
      >
        <Italic className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')}
        className={btnClass(isUnderline)}
        title="Underline"
      >
        <Underline className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough')}
        className={btnClass(isStrikethrough)}
        title="Strikethrough"
      >
        <Strikethrough className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'code')}
        className={btnClass(isCode)}
        title="Inline Code"
      >
        <Code className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-slate-200 mx-1" />

      <button
        type="button"
        onClick={toggleBulletList}
        className={btnClass(blockType === 'bullet')}
        title="Bullet List"
      >
        <List className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={toggleNumberedList}
        className={btnClass(blockType === 'number')}
        title="Numbered List"
      >
        <ListOrdered className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={toggleQuote}
        className={btnClass(blockType === 'quote')}
        title="Quote"
      >
        <Quote className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={toggleCodeBlock}
        className={btnClass(blockType === 'code')}
        title="Code Block"
      >
        <FileCode className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={openLinkPopup}
        className={btnClass(isLink || linkPopupOpen)}
        title="Insert or Edit Link"
      >
        <Link2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={openImagePopup}
        className={btnClass(imagePopupOpen)}
        title="Insert Google Drive Image"
      >
        <ImageIcon className="w-4 h-4" />
      </button>
    </div>

    {linkPopupOpen && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[2px]"
        onClick={() => setLinkPopupOpen(false)}
      >
        <div
          className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-xl p-5 space-y-3.5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setLinkPopupOpen(false);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              handleApplyLink();
            }
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingExistingLink ? 'Edit Link' : 'Insert Link'}
            </h3>
            <button
              type="button"
              onClick={() => setLinkPopupOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="relative">
              <AlignLeft className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="Text"
                autoFocus
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div className="relative">
              <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  if (linkError) setLinkError(null);
                }}
                placeholder="Paste a link (https://...)"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            {parsedLinkPreview && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/90">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden">
                    {parsedLinkPreview.isMailto ? (
                      <Mail className="w-4 h-4 text-slate-600" />
                    ) : parsedLinkPreview.faviconUrl ? (
                      <img
                        src={parsedLinkPreview.faviconUrl}
                        alt=""
                        className="w-4 h-4 object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <Globe className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {parsedLinkPreview.displayTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {parsedLinkPreview.domain} • {parsedLinkPreview.href}
                    </p>
                  </div>
                </div>
                <a
                  href={parsedLinkPreview.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors shrink-0"
                  title="Open link in new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {linkError && (
              <p className="text-xs text-rose-600 font-medium">{linkError}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              {editingExistingLink && (
                <button
                  type="button"
                  onClick={handleRemoveLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-full transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Link</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLinkPopupOpen(false)}
                className="px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!linkUrl.trim()}
                onClick={handleApplyLink}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors disabled:opacity-40"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    {imagePopupOpen && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[2px]"
        onClick={() => setImagePopupOpen(false)}
      >
        <div
          className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-xl p-5 space-y-3.5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setImagePopupOpen(false);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              handleInsertDriveImage();
            }
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-slate-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                Insert Google Drive Image
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setImagePopupOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Paste a Google Drive share link. For security, only <span className="font-medium text-slate-700">drive.google.com</span> links are accepted and converted to a direct preview.
          </p>

          <div className="space-y-2.5">
            <div className="relative">
              <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="url"
                value={driveLinkInput}
                onChange={(e) => handleDriveLinkChange(e.target.value)}
                placeholder="https://drive.google.com/file/d/.../view"
                autoFocus
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div className="relative">
              <AlignLeft className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={imageAltInput}
                onChange={(e) => setImageAltInput(e.target.value)}
                placeholder="Caption / Alt text (optional)"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            {drivePreviewUrl && drivePreviewStatus !== 'error' && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-2 space-y-1.5">
                {drivePreviewStatus === 'loading' && (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
                    <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-slate-800 animate-spin" />
                    <span>Processing Google Drive link &amp; loading preview...</span>
                  </div>
                )}
                <img
                  src={drivePreviewUrl}
                  alt={imageAltInput || 'Google Drive preview'}
                  onLoad={() => setDrivePreviewStatus('loaded')}
                  onError={handleDriveImageError}
                  className={`w-full max-h-44 object-contain rounded-lg ${
                    drivePreviewStatus === 'loaded' ? 'block' : 'hidden'
                  }`}
                />
                {drivePreviewStatus === 'loaded' && (
                  <p className="text-[11px] text-emerald-700 font-medium px-1">
                    Preview ready — click Insert Image to add it to your article
                  </p>
                )}
              </div>
            )}

            {imageError && (
              <p className="text-xs text-rose-600 font-medium">{imageError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setImagePopupOpen(false)}
              className="px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={drivePreviewStatus !== 'loaded'}
              onClick={handleInsertDriveImage}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors disabled:opacity-40"
            >
              Insert Image
            </button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
};

interface MarkdownSyncPluginProps {
  value: string;
  lastEmittedRef: React.MutableRefObject<string | null>;
}

const MarkdownSyncPlugin: React.FC<MarkdownSyncPluginProps> = ({ value, lastEmittedRef }) => {
  const [editor] = useLexicalComposerContext();
  const initializedRef = useRef(false);

  useEffect(() => {
    // Skip re-importing if this exact value just came from OnChangePlugin
    if (initializedRef.current && lastEmittedRef.current === value) {
      return;
    }
    initializedRef.current = true;
    lastEmittedRef.current = value;

    editor.update(() => {
      $convertFromMarkdownString(value || '', EDITOR_TRANSFORMERS);
    });
  }, [editor, value, lastEmittedRef]);

  return null;
};

export const LexicalEditor: React.FC<LexicalEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your story here... Use # for headings, > for quotes, or the toolbar above.',
}) => {
  const lastEmittedRef = useRef<string | null>(null);

  const initialConfig = {
    namespace: 'JournalLexicalEditor',
    theme: editorTheme,
    onError: (error: Error) => {
      console.error('Lexical editor error:', error);
    },
    nodes: [
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      CodeNode,
      CodeHighlightNode,
      LinkNode,
      AutoLinkNode,
      ImageNode,
    ],
  };

  const handleEditorChange = (editorState: EditorState) => {
    editorState.read(() => {
      const markdown = $convertToMarkdownString(EDITOR_TRANSFORMERS);
      lastEmittedRef.current = markdown;
      onChange(markdown);
    });
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl focus-within:ring-2 focus-within:ring-slate-900/10 transition-shadow">
      <LexicalComposer initialConfig={initialConfig}>
        <ToolbarPlugin />
        <div className="relative min-h-[340px]">
          <RichTextPlugin
            contentEditable={
              <ContentEditable className="min-h-[340px] p-4 sm:p-5 text-sm sm:text-base text-slate-800 focus:outline-none leading-relaxed" />
            }
            placeholder={
              <div className="pointer-events-none absolute top-4 sm:top-5 left-4 sm:left-5 text-sm sm:text-base text-slate-400 select-none">
                {placeholder}
              </div>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin validateUrl={isSafeLinkUrl} />
          <MarkdownShortcutPlugin transformers={EDITOR_TRANSFORMERS} />
          <OnChangePlugin onChange={handleEditorChange} ignoreSelectionChange />
          <MarkdownSyncPlugin value={value} lastEmittedRef={lastEmittedRef} />
        </div>
      </LexicalComposer>
    </div>
  );
};
