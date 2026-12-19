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
import { LinkNode, AutoLinkNode, TOGGLE_LINK_COMMAND, $isLinkNode } from '@lexical/link';
import { $convertFromMarkdownString, $convertToMarkdownString, TRANSFORMERS } from '@lexical/markdown';
import { $setBlocksType } from '@lexical/selection';
import { $findMatchingParent, $getNearestNodeOfType, mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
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
  Bold,
  Code,
  FileCode,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react';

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

  const toggleLink = () => {
    if (isLink) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
      return;
    }
    const url = window.prompt('Enter link URL (https://...)');
    if (!url) return;
    const trimmed = url.trim();
    if (!isSafeLinkUrl(trimmed)) {
      window.alert('Please enter a valid http://, https://, or mailto: URL.');
      return;
    }
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, trimmed);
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
        onClick={toggleLink}
        className={btnClass(isLink)}
        title="Insert or Remove Link"
      >
        <Link2 className="w-4 h-4" />
      </button>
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
      $convertFromMarkdownString(value || '', TRANSFORMERS);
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
    ],
  };

  const handleEditorChange = (editorState: EditorState) => {
    editorState.read(() => {
      const markdown = $convertToMarkdownString(TRANSFORMERS);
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
          <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
          <OnChangePlugin onChange={handleEditorChange} ignoreSelectionChange />
          <MarkdownSyncPlugin value={value} lastEmittedRef={lastEmittedRef} />
        </div>
      </LexicalComposer>
    </div>
  );
};
