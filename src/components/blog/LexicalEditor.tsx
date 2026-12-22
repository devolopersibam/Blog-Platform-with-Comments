import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { TablePlugin } from '@lexical/react/LexicalTablePlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { HeadingNode, QuoteNode, $createHeadingNode, $createQuoteNode, $isHeadingNode } from '@lexical/rich-text';
import { ListNode, ListItemNode, INSERT_UNORDERED_LIST_COMMAND, INSERT_ORDERED_LIST_COMMAND, REMOVE_LIST_COMMAND, $isListNode } from '@lexical/list';
import { CodeNode, CodeHighlightNode, $createCodeHighlightNode, $createCodeNode, $isCodeHighlightNode, $isCodeNode } from '@lexical/code';
import {
  TableNode,
  TableRowNode,
  TableCellNode,
  TableCellHeaderStates,
  INSERT_TABLE_COMMAND,
  $createTableNode,
  $createTableRowNode,
  $createTableCellNode,
  $isTableNode,
  $isTableRowNode,
  $isTableCellNode,
  $insertTableRowAtSelection,
  $insertTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $deleteTableColumnAtSelection,
} from '@lexical/table';
import { LinkNode, AutoLinkNode, TOGGLE_LINK_COMMAND, $createLinkNode, $isLinkNode } from '@lexical/link';
import { $generateNodesFromDOM } from '@lexical/html';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  ElementTransformer,
  isTableRowDivider,
  TRANSFORMERS,
} from '@lexical/markdown';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { $getSelectionStyleValueForProperty, $patchStyleText, $setBlocksType } from '@lexical/selection';
import { $findMatchingParent, $getNearestNodeOfType, mergeRegister } from '@lexical/utils';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isLineBreakNode,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $isTextNode,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_CRITICAL,
  EditorState,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  LexicalEditor as LexicalEditorInstance,
  LexicalNode,
  REDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ClipboardPaste,
  Code,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FileCode,
  FileText,
  Globe,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Mail,
  Palette,
  Pilcrow,
  Play,
  Quote,
  Redo2,
  RotateCcw,
  Search,
  Strikethrough,
  Subscript,
  Superscript,
  Table as TableIcon,
  Trash2,
  Underline,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import { CodeBlockCustomColors, CodeBlockStyle } from '../../types';
import { ImageNode, $createImageNode, IMAGE_TRANSFORMER } from './LexicalImageNode';
import { YouTubeNode, $createYouTubeNode, YOUTUBE_TRANSFORMER } from './LexicalYouTubeNode';
import { parseTrustedCloudImageUrl, parseYouTubeVideoUrl } from '../../lib/media';
import {
  GOOGLE_FONTS,
  GoogleFontCategory,
  loadGoogleFont,
  loadGoogleFontsFromEditorState,
} from '../../lib/googleFonts';

const TABLE_ROW_REG_EXP = /^\|(.+)\|$/;

const parseMarkdownTableCells = (rowText: string): string[] =>
  rowText
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());

const TABLE_TRANSFORMER: ElementTransformer = {
  dependencies: [TableNode, TableRowNode, TableCellNode],
  export: (node) => {
    if (!$isTableNode(node)) return null;
    const rows = node.getChildren().filter($isTableRowNode);
    if (rows.length === 0) return null;

    const lines: string[] = [];
    rows.forEach((row, rowIndex) => {
      const cells = row.getChildren().filter($isTableCellNode);
      const cellTexts = cells.map((cell) => cell.getTextContent().replace(/\n+/g, ' ').trim());
      lines.push(`| ${cellTexts.join(' | ')} |`);
      if (rowIndex === 0) {
        lines.push(`| ${cellTexts.map(() => '---').join(' | ')} |`);
      }
    });
    return lines.join('\n');
  },
  regExp: TABLE_ROW_REG_EXP,
  replace: (parentNode, children, match) => {
    const rowText = match[0];

    // Divider row (| --- | --- |): promote previous row to header cells
    if (isTableRowDivider(rowText)) {
      const prevSibling = parentNode.getPreviousSibling();
      if (prevSibling && $isTableNode(prevSibling)) {
        const lastRow = prevSibling.getLastChild();
        if (lastRow && $isTableRowNode(lastRow)) {
          for (const cell of lastRow.getChildren()) {
            if ($isTableCellNode(cell)) {
              cell.setHeaderStyles(TableCellHeaderStates.ROW);
            }
          }
        }
        parentNode.remove();
        return;
      }
    }

    const cells = parseMarkdownTableCells(rowText);
    if (cells.length === 0) return;

    const tableRow = $createTableRowNode();
    for (const cellText of cells) {
      const cell = $createTableCellNode(TableCellHeaderStates.NO_STATUS);
      const paragraph = $createParagraphNode();
      if (cellText) {
        paragraph.append($createTextNode(cellText));
      }
      cell.append(paragraph);
      tableRow.append(cell);
    }

    const prevSibling = parentNode.getPreviousSibling();
    if (prevSibling && $isTableNode(prevSibling)) {
      prevSibling.append(tableRow);
      parentNode.remove();
      return;
    }

    // Also preserve inline children if single cell fallback not needed
    void children;
    const tableNode = $createTableNode();
    tableNode.append(tableRow);
    parentNode.replace(tableNode);
  },
  type: 'element',
};

const normalizeMarkdownLineEndings = (md: string): string => md.replace(/\r\n?/g, '\n');

const isInlineForRoot = (node: LexicalNode): boolean =>
  $isTextNode(node) || $isLineBreakNode(node) || ($isElementNode(node) && node.isInline());

const wrapInlineNodesForRoot = (nodes: LexicalNode[]): LexicalNode[] => {
  const result: LexicalNode[] = [];
  let inlineBuffer: LexicalNode[] = [];

  const flushBuffer = () => {
    if (inlineBuffer.length === 0) return;
    const paragraph = $createParagraphNode();
    paragraph.append(...inlineBuffer);
    result.push(paragraph);
    inlineBuffer = [];
  };

  for (const node of nodes) {
    if (isInlineForRoot(node)) {
      // Skip pure whitespace text nodes between block elements
      if ($isTextNode(node) && !node.getTextContent().trim() && inlineBuffer.length === 0) {
        continue;
      }
      inlineBuffer.push(node);
    } else {
      flushBuffer();
      result.push(node);
    }
  }
  flushBuffer();
  return result;
};

const parseMarkdownAndHtmlToLexicalNodes = (
  editor: LexicalEditorInstance,
  rawMarkdown: string
): LexicalNode[] => {
  const normalized = normalizeMarkdownLineEndings(rawMarkdown || '').trim();
  if (!normalized) return [];

  const renderedHtml = marked.parse(normalized, {
    gfm: true,
    breaks: true,
    async: false,
  }) as string;

  const cleanHtml = DOMPurify.sanitize(renderedHtml, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });

  const parser = new DOMParser();
  const dom = parser.parseFromString(cleanHtml, 'text/html');

  // Resolve Vite public/ asset paths (e.g. "public/pwa-192x192.png" -> "/pwa-192x192.png")
  dom.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('public/')) {
      img.setAttribute('src', `/${src.slice('public/'.length)}`);
    } else if (src.startsWith('./public/')) {
      img.setAttribute('src', `/${src.slice('./public/'.length)}`);
    }
  });

  const generated = $generateNodesFromDOM(editor, dom);
  return wrapInlineNodesForRoot(generated);
};

const EDITOR_TRANSFORMERS = [IMAGE_TRANSFORMER, YOUTUBE_TRANSFORMER, TABLE_TRANSFORMER, ...TRANSFORMERS];

const FONT_SIZE_OPTIONS = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'];

const TEXT_COLORS = [
  { label: 'Default', value: '' },
  { label: 'Slate', value: '#1e293b' },
  { label: 'Muted', value: '#64748b' },
  { label: 'Red', value: '#dc2626' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Emerald', value: '#059669' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Purple', value: '#7c3aed' },
];

const HIGHLIGHT_COLORS = [
  { label: 'None', value: '' },
  { label: 'Yellow', value: '#fef08a' },
  { label: 'Green', value: '#bbf7d0' },
  { label: 'Sky', value: '#bae6fd' },
  { label: 'Pink', value: '#fbcfe8' },
  { label: 'Orange', value: '#fed7aa' },
];

export const CODE_BLOCK_STYLES: Array<{
  id: CodeBlockStyle;
  label: string;
  swatch: string;
  border: string;
}> = [
  { id: 'obsidian', label: 'Obsidian', swatch: '#0f172a', border: '#1e293b' },
  { id: 'github-light', label: 'GitHub Light', swatch: '#f8fafc', border: '#cbd5e1' },
  { id: 'monokai', label: 'Monokai', swatch: '#1e1e1e', border: '#333333' },
  { id: 'nord', label: 'Nord', swatch: '#2e3440', border: '#3b4252' },
  { id: 'solarized', label: 'Solarized', swatch: '#fdf6e3', border: '#e2dac4' },
  { id: 'terminal', label: 'Terminal', swatch: '#09090b', border: '#27272a' },
];

export const CODE_BLOCK_STYLE_DEFAULTS: Record<CodeBlockStyle, Required<CodeBlockCustomColors>> = {
  obsidian: {
    bg: '#0f172a',
    headerBg: '#1e293b',
    text: '#e2e8f0',
    headerText: '#94a3b8',
    border: '#1e293b',
    accent: '#c084fc',
  },
  'github-light': {
    bg: '#f8fafc',
    headerBg: '#f1f5f9',
    text: '#0f172a',
    headerText: '#475569',
    border: '#e2e8f0',
    accent: '#7c3aed',
  },
  monokai: {
    bg: '#1e1e1e',
    headerBg: '#2d2d2d',
    text: '#f8f8f2',
    headerText: '#a6e22e',
    border: '#333333',
    accent: '#f92672',
  },
  nord: {
    bg: '#2e3440',
    headerBg: '#3b4252',
    text: '#eceff4',
    headerText: '#88c0d0',
    border: '#3b4252',
    accent: '#81a1c1',
  },
  solarized: {
    bg: '#fdf6e3',
    headerBg: '#eee8d5',
    text: '#586e75',
    headerText: '#b58900',
    border: '#e2dac4',
    accent: '#268bd2',
  },
  terminal: {
    bg: '#09090b',
    headerBg: '#18181b',
    text: '#e4e4e7',
    headerText: '#4ade80',
    border: '#27272a',
    accent: '#4ade80',
  },
};

const TERMINAL_COLOR_PRESETS: Array<{
  label: string;
  colors: Required<CodeBlockCustomColors>;
}> = [
  {
    label: 'Matrix Green',
    colors: {
      bg: '#09090b',
      headerBg: '#18181b',
      text: '#e4e4e7',
      headerText: '#4ade80',
      border: '#27272a',
      accent: '#4ade80',
    },
  },
  {
    label: 'Amber CRT',
    colors: {
      bg: '#0c0a09',
      headerBg: '#1c1917',
      text: '#fef3c7',
      headerText: '#fbbf24',
      border: '#292524',
      accent: '#fbbf24',
    },
  },
  {
    label: 'Cyan Frost',
    colors: {
      bg: '#080c14',
      headerBg: '#0f172a',
      text: '#e0f2fe',
      headerText: '#22d3ee',
      border: '#1e293b',
      accent: '#22d3ee',
    },
  },
  {
    label: 'Rose Neon',
    colors: {
      bg: '#0d090f',
      headerBg: '#1b1220',
      text: '#fce7f3',
      headerText: '#fb7185',
      border: '#2e1d36',
      accent: '#fb7185',
    },
  },
  {
    label: 'Lavender',
    colors: {
      bg: '#0b0a14',
      headerBg: '#161426',
      text: '#ede9fe',
      headerText: '#c084fc',
      border: '#272442',
      accent: '#c084fc',
    },
  },
  {
    label: 'Mono Ice',
    colors: {
      bg: '#09090b',
      headerBg: '#18181b',
      text: '#f4f4f5',
      headerText: '#a1a1aa',
      border: '#27272a',
      accent: '#f4f4f5',
    },
  },
];

const getCodeStyleCssVars = (colors?: CodeBlockCustomColors | null): React.CSSProperties => {
  if (!colors) return {};
  const vars: Record<string, string> = {};
  if (colors.bg) vars['--code-bg'] = colors.bg;
  if (colors.headerBg) vars['--code-header-bg'] = colors.headerBg;
  if (colors.text) vars['--code-text'] = colors.text;
  if (colors.headerText) vars['--code-header-text'] = colors.headerText;
  if (colors.border) vars['--code-border'] = colors.border;
  if (colors.accent) vars['--code-accent'] = colors.accent;
  return vars as React.CSSProperties;
};

const CODE_LANGUAGES = [
  'typescript',
  'javascript',
  'tsx',
  'jsx',
  'python',
  'bash',
  'json',
  'html',
  'css',
  'sql',
  'rust',
  'go',
  'java',
  'yaml',
  'markdown',
];

interface LexicalEditorProps {
  value: string;
  editorStateJson?: string;
  codeBlockStyle?: CodeBlockStyle;
  codeBlockColors?: CodeBlockCustomColors | null;
  onChange: (markdown: string) => void;
  onEditorStateChange?: (json: string) => void;
  onCodeBlockStyleChange?: (style: CodeBlockStyle) => void;
  onCodeBlockColorsChange?: (colors: CodeBlockCustomColors | null) => void;
  findReplaceContainer?: HTMLElement | null;
  placeholder?: string;
  minHeightClassName?: string;
  markdownRows?: number;
}

export const stripMarkdownToPlainText = (markdown: string): string =>
  markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const isSafeLinkUrl = (url: string): boolean => {
  const trimmed = url.trim();
  if (!trimmed) return false;
  // Allow safe relative paths and hash anchors on the user's own side (blocking // protocol-relative)
  if (/^(\/(?!\/)|#|\.\.?\/)[^\s"'<>]*$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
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
  code: 'journal-code-block',
  codeHighlight: {
    atrule: 'journal-code-token-atrule',
    attr: 'journal-code-token-attr',
    boolean: 'journal-code-token-boolean',
    builtin: 'journal-code-token-builtin',
    cdata: 'journal-code-token-comment',
    char: 'journal-code-token-char',
    class: 'journal-code-token-class',
    'class-name': 'journal-code-token-class',
    comment: 'journal-code-token-comment',
    constant: 'journal-code-token-constant',
    deleted: 'journal-code-token-variable',
    doctype: 'journal-code-token-comment',
    entity: 'journal-code-token-operator',
    function: 'journal-code-token-function',
    important: 'journal-code-token-important',
    inserted: 'journal-code-token-string',
    keyword: 'journal-code-token-keyword',
    namespace: 'journal-code-token-variable',
    number: 'journal-code-token-number',
    operator: 'journal-code-token-operator',
    prolog: 'journal-code-token-comment',
    property: 'journal-code-token-property',
    punctuation: 'journal-code-token-punctuation',
    regex: 'journal-code-token-regex',
    selector: 'journal-code-token-selector',
    string: 'journal-code-token-string',
    symbol: 'journal-code-token-property',
    tag: 'journal-code-token-property',
    url: 'journal-code-token-url',
    variable: 'journal-code-token-variable',
  },
  table: 'journal-lexical-table',
  tableCell: 'journal-lexical-table-cell',
  tableCellHeader: 'journal-lexical-table-cell-header',
  tableCellSelected: 'journal-lexical-table-cell-selected',
  link: 'text-blue-600 underline hover:text-blue-700',
  text: {
    bold: 'font-semibold text-slate-900',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
    subscript: 'align-sub text-[0.75em]',
    superscript: 'align-super text-[0.75em]',
    code: 'font-mono text-[0.875em] bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded-md',
  },
};

const LEXICAL_NODES = [
  HeadingNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  CodeNode,
  CodeHighlightNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  LinkNode,
  AutoLinkNode,
  ImageNode,
  YouTubeNode,
];

interface ToolbarPluginProps {
  editorMode: 'rich' | 'markdown';
  onRequestModeSwitch: (target: 'rich' | 'markdown') => void;
  findReplaceOpen: boolean;
  onToggleFindReplace: () => void;
  codeBlockStyle: CodeBlockStyle;
  codeBlockColors?: CodeBlockCustomColors | null;
  onCodeBlockStyleChange?: (style: CodeBlockStyle) => void;
  onCodeBlockColorsChange?: (colors: CodeBlockCustomColors | null) => void;
}

const ToolbarPlugin: React.FC<ToolbarPluginProps> = ({
  editorMode,
  onRequestModeSwitch,
  findReplaceOpen,
  onToggleFindReplace,
  codeBlockStyle,
  codeBlockColors,
  onCodeBlockStyleChange,
  onCodeBlockColorsChange,
}) => {
  const [editor] = useLexicalComposerContext();
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [blockType, setBlockType] = useState<string>('paragraph');
  const [fontFamily, setFontFamily] = useState<string>('');
  const [fontSize, setFontSize] = useState<string>('16px');
  const [fontColor, setFontColor] = useState<string>('');
  const [bgColor, setBgColor] = useState<string>('');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isSubscript, setIsSubscript] = useState(false);
  const [isSuperscript, setIsSuperscript] = useState(false);
  const [isCode, setIsCode] = useState(false);
  const [isLink, setIsLink] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState('');
  const [codeLangMenuOpen, setCodeLangMenuOpen] = useState(false);
  const [codeLangSearch, setCodeLangSearch] = useState('');
  const [customLanguages, setCustomLanguages] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('journal_custom_code_languages');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const codeLangRef = useRef<HTMLDivElement | null>(null);
  const [codeColorsOpen, setCodeColorsOpen] = useState(false);
  const codeColorsRef = useRef<HTMLDivElement | null>(null);
  const [isInTable, setIsInTable] = useState(false);

  const [tablePopupOpen, setTablePopupOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableIncludeHeader, setTableIncludeHeader] = useState(true);
  const [hoverGrid, setHoverGrid] = useState<{ r: number; c: number } | null>(null);

  const [pasteMdOpen, setPasteMdOpen] = useState(false);
  const [pasteMdText, setPasteMdText] = useState('');
  const [pasteMdView, setPasteMdView] = useState<'write' | 'split' | 'preview'>('write');

  const [caseMenuOpen, setCaseMenuOpen] = useState(false);
  const [textColorOpen, setTextColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);

  const [linkPopupOpen, setLinkPopupOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [editingExistingLink, setEditingExistingLink] = useState(false);

  const [imagePopupOpen, setImagePopupOpen] = useState(false);
  const [driveLinkInput, setDriveLinkInput] = useState('');
  const [imageAltInput, setImageAltInput] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);

  const parsedDrivePreview = parseTrustedCloudImageUrl(driveLinkInput);
  const [drivePreviewUrl, setDrivePreviewUrl] = useState<string>('');
  const [drivePreviewStatus, setDrivePreviewStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [driveFallbackIndex, setDriveFallbackIndex] = useState<number>(0);

  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [fontSearch, setFontSearch] = useState('');
  const [fontCategory, setFontCategory] = useState<'All' | GoogleFontCategory>('All');

  const activeFontLabel = (() => {
    if (!fontFamily) return 'Default (System)';
    const clean = fontFamily.split(',')[0].replace(/['"]/g, '').trim();
    return clean || 'Default (System)';
  })();

  const filteredFonts = GOOGLE_FONTS.filter((f) => {
    const matchesCat = fontCategory === 'All' || f.category === fontCategory;
    const matchesSearch = !fontSearch.trim() || f.name.toLowerCase().includes(fontSearch.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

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
    setIsSubscript(selection.hasFormat('subscript'));
    setIsSuperscript(selection.hasFormat('superscript'));
    setIsCode(selection.hasFormat('code'));

    setFontFamily($getSelectionStyleValueForProperty(selection, 'font-family', ''));
    setFontSize($getSelectionStyleValueForProperty(selection, 'font-size', '16px'));
    setFontColor($getSelectionStyleValueForProperty(selection, 'color', ''));
    setBgColor($getSelectionStyleValueForProperty(selection, 'background-color', ''));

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

    const tableCell = $getNearestNodeOfType(anchorNode, TableCellNode);
    setIsInTable(Boolean(tableCell));

    if ($isListNode(element)) {
      const parentList = $getNearestNodeOfType<ListNode>(anchorNode, ListNode);
      const type = parentList ? parentList.getListType() : element.getListType();
      setBlockType(type);
      setCodeLanguage('');
    } else {
      const type = $isHeadingNode(element) ? element.getTag() : element.getType();
      setBlockType(type);
      if ($isCodeNode(element)) {
        setCodeLanguage(element.getLanguage() || '');
      } else {
        setCodeLanguage('');
      }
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

  const applyStyle = (styles: Record<string, string>) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $patchStyleText(selection, styles);
      }
    });
  };

  const stepFontSize = (delta: number) => {
    const currentPx = parseInt(fontSize, 10) || 16;
    const nextPx = Math.min(48, Math.max(10, currentPx + delta));
    const next = `${nextPx}px`;
    setFontSize(next);
    applyStyle({ 'font-size': next });
  };

  const applyTextCase = (mode: 'upper' | 'lower' | 'title' | 'sentence') => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      const nodes = selection.getNodes();
      for (const node of nodes) {
        if ($isTextNode(node)) {
          const text = node.getTextContent();
          let transformed = text;
          if (mode === 'upper') transformed = text.toUpperCase();
          else if (mode === 'lower') transformed = text.toLowerCase();
          else if (mode === 'title') {
            transformed = text.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
          } else {
            transformed = text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (ch) => ch.toUpperCase());
          }
          if (transformed !== text) {
            node.setTextContent(transformed);
          }
        }
      }
    });
    setCaseMenuOpen(false);
  };

  const clearFormatting = () => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      $patchStyleText(selection, {
        'font-family': '',
        'font-size': '',
        color: '',
        'background-color': '',
      });
      for (const node of selection.getNodes()) {
        if ($isTextNode(node) && node.getFormat() !== 0) {
          node.setFormat(0);
        }
      }
    });
  };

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
        $setBlocksType(selection, () => $createCodeNode(codeLanguage.trim() || undefined));
      }
    });
  };

  useEffect(() => {
    if (!codeLangMenuOpen && !codeColorsOpen) return;
    const handleDown = (e: PointerEvent) => {
      if (codeLangMenuOpen && codeLangRef.current && !codeLangRef.current.contains(e.target as Node)) {
        setCodeLangMenuOpen(false);
      }
      if (codeColorsOpen && codeColorsRef.current && !codeColorsRef.current.contains(e.target as Node)) {
        setCodeColorsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCodeLangMenuOpen(false);
        setCodeColorsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [codeLangMenuOpen, codeColorsOpen]);

  const resolvedCodeColors: Required<CodeBlockCustomColors> = {
    ...CODE_BLOCK_STYLE_DEFAULTS[codeBlockStyle],
    ...(codeBlockColors || {}),
  };

  const hasCustomCodeColors = Boolean(codeBlockColors && Object.keys(codeBlockColors).length > 0);

  const handleUpdateCodeColor = (field: keyof CodeBlockCustomColors, hex: string) => {
    if (!onCodeBlockColorsChange) return;
    onCodeBlockColorsChange({
      ...resolvedCodeColors,
      [field]: hex,
    });
  };

  const allCodeLanguages = Array.from(new Set([...CODE_LANGUAGES, ...customLanguages]));
  const normalizedLangSearch = codeLangSearch.trim().toLowerCase();
  const filteredCodeLanguages = allCodeLanguages.filter((lang) =>
    !normalizedLangSearch || lang.toLowerCase().includes(normalizedLangSearch)
  );
  const canAddCustomLanguage =
    Boolean(normalizedLangSearch) &&
    !allCodeLanguages.some((l) => l.toLowerCase() === normalizedLangSearch);

  const handleSelectOrAddLanguage = (lang: string) => {
    const clean = lang.trim();
    if (clean && !allCodeLanguages.some((l) => l.toLowerCase() === clean.toLowerCase())) {
      const nextCustom = [...customLanguages, clean];
      setCustomLanguages(nextCustom);
      try {
        localStorage.setItem('journal_custom_code_languages', JSON.stringify(nextCustom));
      } catch {
        // Ignore storage quota errors
      }
    }
    handleCodeLanguageChange(clean);
    setCodeLangSearch('');
    setCodeLangMenuOpen(false);
  };

  const handleCodeLanguageChange = (nextLang: string) => {
    setCodeLanguage(nextLang);
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      const anchorNode = selection.anchor.getNode();
      const codeNode = $isCodeNode(anchorNode)
        ? anchorNode
        : $getNearestNodeOfType(anchorNode, CodeNode);
      if (codeNode && $isCodeNode(codeNode)) {
        codeNode.setLanguage(nextLang.trim() || undefined);
      }
    });
  };

  const handleInsertTable = (rows: number, cols: number, includeHeader: boolean) => {
    const safeRows = Math.max(1, Math.min(20, rows));
    const safeCols = Math.max(1, Math.min(12, cols));
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) {
        $getRoot().selectEnd();
      }
    });
    editor.dispatchCommand(INSERT_TABLE_COMMAND, {
      rows: String(safeRows),
      columns: String(safeCols),
      includeHeaders: includeHeader ? { rows: true, columns: false } : false,
    });
    setTablePopupOpen(false);
    setHoverGrid(null);
    editor.focus();
  };

  const handleInsertPastedMarkdown = (replaceAll: boolean) => {
    const trimmed = normalizeMarkdownLineEndings(pasteMdText).trim();
    if (!trimmed) return;
    editor.update(() => {
      const nodes = parseMarkdownAndHtmlToLexicalNodes(editor, trimmed);
      if (nodes.length === 0) return;
      if (replaceAll) {
        const root = $getRoot();
        root.clear();
        root.append(...nodes);
        return;
      }
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        selection.insertNodes(nodes);
      } else {
        $getRoot().append(...nodes);
      }
    });
    setPasteMdOpen(false);
    setPasteMdText('');
    setPasteMdView('write');
    editor.focus();
  };

  const handleTableAction = (
    action: 'row-above' | 'row-below' | 'col-left' | 'col-right' | 'del-row' | 'del-col' | 'del-table'
  ) => {
    editor.update(() => {
      if (action === 'row-above') $insertTableRowAtSelection(false);
      else if (action === 'row-below') $insertTableRowAtSelection(true);
      else if (action === 'col-left') $insertTableColumnAtSelection(false);
      else if (action === 'col-right') $insertTableColumnAtSelection(true);
      else if (action === 'del-row') $deleteTableRowAtSelection();
      else if (action === 'del-col') $deleteTableColumnAtSelection();
      else if (action === 'del-table') {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          const tableNode = $getNearestNodeOfType(selection.anchor.getNode(), TableNode);
          if (tableNode && $isTableNode(tableNode)) {
            tableNode.remove();
          }
        }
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

  const parsedYouTubeLink = parseYouTubeVideoUrl(linkUrl);

  const handleInsertYouTubeVideo = () => {
    if (!parsedYouTubeLink) return;
    const videoTitle = linkText.trim();
    editor.update(() => {
      const selection = $getSelection();
      const ytNode = $createYouTubeNode({
        videoId: parsedYouTubeLink.videoId,
        title: videoTitle,
      });
      if ($isRangeSelection(selection)) {
        selection.insertNodes([ytNode]);
      } else {
        const root = $getRoot();
        const paragraph = $createParagraphNode();
        paragraph.append(ytNode);
        root.append(paragraph);
      }
    });
    setLinkPopupOpen(false);
    setLinkText('');
    setLinkUrl('');
    setLinkError(null);
    editor.focus();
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
    const parsed = parseTrustedCloudImageUrl(trimmed);
    if (!parsed) {
      setDrivePreviewUrl('');
      setDrivePreviewStatus('error');
      setImageError(
        'Enter an HTTPS image link from a supported cloud drive or storage provider (Google Drive, OneDrive, Dropbox, iCloud, Box, pCloud, JioCloud, Zoho, Firebase, S3, R2, Cloudinary, GitHub, Unsplash, or Picsum).'
      );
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
    const fallbacks = parsedDrivePreview.fallbackUrls;
    const nextIdx = driveFallbackIndex + 1;
    if (nextIdx < fallbacks.length) {
      setDriveFallbackIndex(nextIdx);
      setDrivePreviewUrl(fallbacks[nextIdx]);
      setDrivePreviewStatus('loading');
    } else {
      setDrivePreviewStatus('error');
      setImageError(
        `Could not load preview from ${parsedDrivePreview.provider}. Make sure the file is shared publicly or uses a direct image URL.`
      );
    }
  };

  const handleInsertDriveImage = () => {
    if (!parsedDrivePreview || drivePreviewStatus !== 'loaded' || !drivePreviewUrl) {
      if (!parsedDrivePreview) {
        setImageError('Please paste a valid image link from a supported cloud drive or storage provider.');
      } else if (drivePreviewStatus === 'loading') {
        setImageError('Please wait for the cloud image preview to finish loading.');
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
    `p-1.5 rounded-lg transition-colors ${
      disabled
        ? 'text-slate-300 cursor-not-allowed'
        : active
          ? 'bg-slate-900 text-white'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!fontMenuOpen && !caseMenuOpen && !highlightOpen && !textColorOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setFontMenuOpen(false);
        setCaseMenuOpen(false);
        setHighlightOpen(false);
        setTextColorOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFontMenuOpen(false);
        setCaseMenuOpen(false);
        setHighlightOpen(false);
        setTextColorOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [fontMenuOpen, caseMenuOpen, highlightOpen, textColorOpen]);

  return (
    <div ref={toolbarRef} className="sticky top-16 z-30 rounded-t-2xl bg-slate-50/95 backdrop-blur-md">
      <div className="px-3 py-2 border-b border-slate-200/80 rounded-t-2xl space-y-1.5">
        {/* Row 1: History, Google Font Family, Size, Case, Clear Formatting + Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
            className={btnClass(false, !canUndo)}
            data-tooltip="Undo" aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
            className={btnClass(false, !canRedo)}
            data-tooltip="Redo" aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          {/* Searchable 100+ Google Fonts Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setFontMenuOpen((p) => !p);
                setCaseMenuOpen(false);
                setHighlightOpen(false);
                setTextColorOpen(false);
              }}
              data-tooltip="Font Family (106 Google Fonts)" aria-label="Font Family (106 Google Fonts)"
              className="h-8 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900/10 inline-flex items-center gap-1.5 min-w-[140px] justify-between"
            >
              <span className="truncate max-w-[120px]">{activeFontLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {fontMenuOpen && (
              <div className="absolute left-0 top-full mt-1 z-40 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-2.5 space-y-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={fontSearch}
                    onChange={(e) => setFontSearch(e.target.value)}
                    placeholder={`Search ${GOOGLE_FONTS.length} Google Fonts...`}
                    autoFocus
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {(['All', 'Sans', 'Serif', 'Display', 'Handwriting', 'Mono'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFontCategory(cat)}
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-full transition-colors ${
                        fontCategory === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setFontFamily('');
                      applyStyle({ 'font-family': '' });
                      setFontMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                      !fontFamily ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Default (System)
                  </button>
                  {filteredFonts.map((font) => {
                    const isSelected = activeFontLabel.toLowerCase() === font.name.toLowerCase();
                    return (
                      <button
                        key={font.name}
                        type="button"
                        onMouseEnter={() => loadGoogleFont(font.name)}
                        onClick={() => {
                          loadGoogleFont(font.name);
                          setFontFamily(font.value);
                          applyStyle({ 'font-family': font.value });
                          setFontMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                          isSelected ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span style={{ fontFamily: font.value }}>{font.name}</span>
                        <span className="text-[10px] text-slate-400">{font.category}</span>
                      </button>
                    );
                  })}
                  {filteredFonts.length === 0 && (
                    <p className="py-4 text-center text-xs text-slate-400">No matching fonts</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Font Size Selector */}
          <select
            value={FONT_SIZE_OPTIONS.includes(fontSize) ? fontSize : '16px'}
            onChange={(e) => {
              setFontSize(e.target.value);
              applyStyle({ 'font-size': e.target.value });
            }}
            data-tooltip="Font Size" aria-label="Font Size"
            className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/10 tabular-nums"
          >
            {FONT_SIZE_OPTIONS.map((sz) => (
              <option key={sz} value={sz}>
                {sz.replace('px', '')}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => stepFontSize(2)}
            className={`${btnClass()} text-xs font-semibold px-2`}
            data-tooltip="Increase Font Size" aria-label="Increase Font Size"
          >
            A^
          </button>
          <button
            type="button"
            onClick={() => stepFontSize(-2)}
            className={`${btnClass()} text-xs font-semibold px-2`}
            data-tooltip="Decrease Font Size" aria-label="Decrease Font Size"
          >
            Av
          </button>

          {/* Change Case */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setCaseMenuOpen((p) => !p);
                setTextColorOpen(false);
                setHighlightOpen(false);
              }}
              className={`${btnClass(caseMenuOpen)} text-xs font-semibold px-2`}
              data-tooltip="Change Text Case" aria-label="Change Text Case"
            >
              Aa
            </button>
            {caseMenuOpen && (
              <div className="absolute left-0 top-full mt-1 z-30 w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs">
                <button
                  type="button"
                  onClick={() => applyTextCase('sentence')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 text-slate-700"
                >
                  Sentence case
                </button>
                <button
                  type="button"
                  onClick={() => applyTextCase('lower')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 text-slate-700"
                >
                  lowercase
                </button>
                <button
                  type="button"
                  onClick={() => applyTextCase('upper')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 text-slate-700"
                >
                  UPPERCASE
                </button>
                <button
                  type="button"
                  onClick={() => applyTextCase('title')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 text-slate-700"
                >
                  Title Case
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={clearFormatting}
            className={btnClass()}
            data-tooltip="Clear All Formatting" aria-label="Clear All Formatting"
          >
            <Eraser className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          <button
            type="button"
            data-find-replace-toggle="true"
            onClick={onToggleFindReplace}
            className={`${btnClass(findReplaceOpen)} inline-flex items-center gap-1.5 px-2.5 text-xs font-medium`}
            data-tooltip="Find & Replace" aria-label="Find & Replace"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find &amp; Replace</span>
          </button>
        </div>

        {/* Rich Text / Markdown Mode Toggle */}
        <div className="inline-flex items-center bg-slate-200/70 p-0.5 rounded-full text-[11px] font-medium shrink-0">
          <button
            type="button"
            onClick={() => onRequestModeSwitch('rich')}
            className={`px-2.5 py-1 rounded-full transition-colors ${
              editorMode === 'rich'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rich Text
          </button>
          <button
            type="button"
            onClick={() => onRequestModeSwitch('markdown')}
            className={`px-2.5 py-1 rounded-full transition-colors ${
              editorMode === 'markdown'
                ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Markdown
          </button>
        </div>
        </div>

        {/* Row 2: Headings, Inline Formatting, Colors, Alignment, Lists, Links & Media */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={setParagraph}
            className={btnClass(blockType === 'paragraph')}
            data-tooltip="Paragraph" aria-label="Paragraph"
          >
            <Pilcrow className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHeading('h1')}
            className={btnClass(blockType === 'h1')}
            data-tooltip="Heading 1" aria-label="Heading 1"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHeading('h2')}
            className={btnClass(blockType === 'h2')}
            data-tooltip="Heading 2" aria-label="Heading 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHeading('h3')}
            className={btnClass(blockType === 'h3')}
            data-tooltip="Heading 3" aria-label="Heading 3"
          >
            <Heading3 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
            className={btnClass(isBold)}
            data-tooltip="Bold" aria-label="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
            className={btnClass(isItalic)}
            data-tooltip="Italic" aria-label="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')}
            className={btnClass(isUnderline)}
            data-tooltip="Underline" aria-label="Underline"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough')}
            className={btnClass(isStrikethrough)}
            data-tooltip="Strikethrough" aria-label="Strikethrough"
          >
            <Strikethrough className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'subscript')}
            className={btnClass(isSubscript)}
            data-tooltip="Subscript" aria-label="Subscript"
          >
            <Subscript className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'superscript')}
            className={btnClass(isSuperscript)}
            data-tooltip="Superscript" aria-label="Superscript"
          >
            <Superscript className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'code')}
            className={btnClass(isCode)}
            data-tooltip="Inline Code" aria-label="Inline Code"
          >
            <Code className="w-4 h-4" />
          </button>

          {/* Highlight Color */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setHighlightOpen((p) => !p);
                setTextColorOpen(false);
                setCaseMenuOpen(false);
              }}
              className={btnClass(highlightOpen || Boolean(bgColor))}
              data-tooltip="Text Highlight Color" aria-label="Text Highlight Color"
            >
              <Highlighter className="w-4 h-4" />
            </button>
            {highlightOpen && (
              <div className="absolute left-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-lg p-2 flex items-center gap-1.5">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => {
                      setBgColor(c.value);
                      applyStyle({ 'background-color': c.value });
                      setHighlightOpen(false);
                    }}
                    data-tooltip={`Highlight: ${c.label}`} aria-label={`Highlight: ${c.label}`}
                    className={`w-5 h-5 rounded-full border ${
                      bgColor === c.value ? 'ring-2 ring-slate-900 ring-offset-1' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.value || '#ffffff' }}
                  />
                ))}
                <label
                  data-tooltip="Custom Highlight Color" aria-label="Custom Highlight Color"
                  className="w-5 h-5 rounded-full border border-slate-300 cursor-pointer flex items-center justify-center text-[10px] font-semibold text-slate-700 bg-[conic-gradient(from_0deg,#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f472b6,#f87171)] overflow-hidden relative"
                >
                  <span className="w-3 h-3 rounded-full bg-white/90 flex items-center justify-center leading-none">+</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(bgColor) ? bgColor : '#fef08a'}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBgColor(val);
                      applyStyle({ 'background-color': val });
                    }}
                    className="sr-only"
                  />
                </label>
                <label
                  data-tooltip="Custom Highlight Color"
                  aria-label="Custom Highlight Color"
                  className="w-5 h-5 rounded-full border border-slate-300 cursor-pointer flex items-center justify-center text-[10px] font-semibold text-slate-700 bg-[conic-gradient(from_0deg,#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f472b6,#f87171)] overflow-hidden relative"
                >
                  <span className="w-3 h-3 rounded-full bg-white/90 flex items-center justify-center leading-none">+</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(bgColor) ? bgColor : '#fef08a'}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBgColor(val);
                      applyStyle({ 'background-color': val });
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Text Color */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setTextColorOpen((p) => !p);
                setHighlightOpen(false);
                setCaseMenuOpen(false);
              }}
              className={`${btnClass(textColorOpen || Boolean(fontColor))} text-xs font-bold px-2 flex flex-col items-center leading-none`}
              data-tooltip="Font Color" aria-label="Font Color"
            >
              <span>A</span>
              <span
                className="w-3.5 h-0.5 rounded-full mt-0.5"
                style={{ backgroundColor: fontColor || '#0f172a' }}
              />
            </button>
            {textColorOpen && (
              <div className="absolute left-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-lg p-2 flex items-center gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => {
                      setFontColor(c.value);
                      applyStyle({ color: c.value });
                      setTextColorOpen(false);
                    }}
                    data-tooltip={`Color: ${c.label}`} aria-label={`Color: ${c.label}`}
                    className={`w-5 h-5 rounded-full border ${
                      fontColor === c.value ? 'ring-2 ring-slate-900 ring-offset-1' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.value || '#0f172a' }}
                  />
                ))}
                <label
                  data-tooltip="Custom Font Color" aria-label="Custom Font Color"
                  className="w-5 h-5 rounded-full border border-slate-300 cursor-pointer flex items-center justify-center text-[10px] font-semibold text-slate-700 bg-[conic-gradient(from_0deg,#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f472b6,#f87171)] overflow-hidden relative"
                >
                  <span className="w-3 h-3 rounded-full bg-white/90 flex items-center justify-center leading-none">+</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(fontColor) ? fontColor : '#0f172a'}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFontColor(val);
                      applyStyle({ color: val });
                    }}
                    className="sr-only"
                  />
                </label>
                <label
                  data-tooltip="Custom Font Color"
                  aria-label="Custom Font Color"
                  className="w-5 h-5 rounded-full border border-slate-300 cursor-pointer flex items-center justify-center text-[10px] font-semibold text-slate-700 bg-[conic-gradient(from_0deg,#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f472b6,#f87171)] overflow-hidden relative"
                >
                  <span className="w-3 h-3 rounded-full bg-white/90 flex items-center justify-center leading-none">+</span>
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(fontColor) ? fontColor : '#0f172a'}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFontColor(val);
                      applyStyle({ color: val });
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          {/* Alignment */}
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'left')}
            className={btnClass()}
            data-tooltip="Align Left" aria-label="Align Left"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'center')}
            className={btnClass()}
            data-tooltip="Align Center" aria-label="Align Center"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'right')}
            className={btnClass()}
            data-tooltip="Align Right" aria-label="Align Right"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'justify')}
            className={btnClass()}
            data-tooltip="Justify" aria-label="Justify"
          >
            <AlignJustify className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={toggleBulletList}
            className={btnClass(blockType === 'bullet')}
            data-tooltip="Bullet List" aria-label="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleNumberedList}
            className={btnClass(blockType === 'number')}
            data-tooltip="Numbered List" aria-label="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleQuote}
            className={btnClass(blockType === 'quote')}
            data-tooltip="Quote" aria-label="Quote"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleCodeBlock}
            className={btnClass(blockType === 'code')}
            data-tooltip="Code Block" aria-label="Code Block"
          >
            <FileCode className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openLinkPopup}
            className={btnClass(isLink || linkPopupOpen)}
            data-tooltip="Insert or Edit Link" aria-label="Insert or Edit Link"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openImagePopup}
            className={btnClass(imagePopupOpen)}
            data-tooltip="Insert Cloud Image" aria-label="Insert Cloud Image"
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          {/* Insert Table Button + Grid Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setTablePopupOpen((prev) => !prev)}
              className={btnClass(tablePopupOpen || isInTable)}
              data-tooltip="Insert Table"
              aria-label="Insert Table"
            >
              <TableIcon className="w-4 h-4" />
            </button>

            {tablePopupOpen && (
              <div className="fixed inset-x-4 bottom-4 sm:inset-auto sm:bottom-auto sm:absolute sm:left-0 sm:top-full sm:mt-2 sm:w-64 bg-white rounded-2xl border border-slate-200/90 shadow-xl p-4 z-50 space-y-3 origin-bottom sm:origin-top-left journal-modal-enter">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    {hoverGrid ? `${hoverGrid.r} × ${hoverGrid.c} Table` : 'Insert Table'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTablePopupOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                    aria-label="Close table menu"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 6x6 Interactive Grid (supports mouse hover & mobile touch drag) */}
                <div
                  className="grid grid-cols-6 gap-1.5 sm:gap-1 p-2 sm:p-1.5 rounded-xl bg-slate-50 border border-slate-200/70 touch-none select-none"
                  onMouseLeave={() => setHoverGrid(null)}
                  onTouchStart={(e) => {
                    const touch = e.touches[0];
                    if (!touch) return;
                    const el = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('[data-grid-r]') as HTMLElement | null;
                    if (el) {
                      const r = Number(el.dataset.gridR);
                      const c = Number(el.dataset.gridC);
                      if (r && c) setHoverGrid({ r, c });
                    }
                  }}
                  onTouchMove={(e) => {
                    const touch = e.touches[0];
                    if (!touch) return;
                    const el = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('[data-grid-r]') as HTMLElement | null;
                    if (el) {
                      const r = Number(el.dataset.gridR);
                      const c = Number(el.dataset.gridC);
                      if (r && c) setHoverGrid({ r, c });
                    }
                  }}
                  onTouchEnd={(e) => {
                    if (hoverGrid) {
                      e.preventDefault();
                      handleInsertTable(hoverGrid.r, hoverGrid.c, tableIncludeHeader);
                    }
                  }}
                >
                  {Array.from({ length: 36 }).map((_, idx) => {
                    const r = Math.floor(idx / 6) + 1;
                    const c = (idx % 6) + 1;
                    const active = hoverGrid ? r <= hoverGrid.r && c <= hoverGrid.c : false;
                    return (
                      <button
                        key={idx}
                        type="button"
                        data-grid-r={r}
                        data-grid-c={c}
                        onMouseEnter={() => setHoverGrid({ r, c })}
                        onClick={() => handleInsertTable(r, c, tableIncludeHeader)}
                        aria-label={`Insert ${r} by ${c} table`}
                        className={`h-7 sm:h-5 rounded-md sm:rounded border transition-colors cursor-pointer touch-manipulation ${
                          active
                            ? 'bg-slate-900 border-slate-900'
                            : 'bg-white border-slate-200 hover:border-slate-400'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Custom Dimensions + Header Toggle */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                      Rows
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={tableRows}
                      onChange={(e) => setTableRows(Number(e.target.value) || 1)}
                      className="w-full px-2.5 py-2 sm:py-1.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                      Columns
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={tableCols}
                      onChange={(e) => setTableCols(Number(e.target.value) || 1)}
                      className="w-full px-2.5 py-2 sm:py-1.5 text-sm sm:text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-1">
                  <input
                    type="checkbox"
                    checked={tableIncludeHeader}
                    onChange={(e) => setTableIncludeHeader(e.target.checked)}
                    className="w-4 h-4 sm:w-3.5 sm:h-3.5 accent-slate-900"
                  />
                  <span>Include header row</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleInsertTable(tableRows, tableCols, tableIncludeHeader)}
                  className="w-full py-2.5 sm:py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-xl transition-colors cursor-pointer touch-manipulation"
                >
                  Insert {tableRows} × {tableCols} Table
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPasteMdOpen(true)}
            className={`${btnClass(pasteMdOpen)} inline-flex items-center gap-1.5 px-2.5 text-xs font-medium`}
            data-tooltip="Paste Markdown" aria-label="Paste Markdown"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Paste MD</span>
          </button>
        </div>
      </div>

      {/* Contextual Code Block Bar (Language Name Input + 6 UI Styles) */}
      {blockType === 'code' && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 border-b border-slate-200/80 bg-slate-50 text-xs">
          <div ref={codeLangRef} className="relative flex items-center gap-2">
            <FileCode className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span className="font-medium text-slate-700 shrink-0">Language:</span>
            <button
              type="button"
              onClick={() => setCodeLangMenuOpen((prev) => !prev)}
              aria-expanded={codeLangMenuOpen}
              className="inline-flex items-center justify-between gap-2 w-40 sm:w-44 px-2.5 py-1 text-xs bg-white border border-slate-200 hover:border-slate-300 rounded-lg font-mono text-slate-800 transition-colors cursor-pointer"
            >
              <span className="truncate">{codeLanguage || 'Select language'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {codeLangMenuOpen && (
              <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-slate-200/90 shadow-xl p-2 z-50 space-y-1.5">
                <input
                  type="text"
                  value={codeLangSearch}
                  onChange={(e) => setCodeLangSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && normalizedLangSearch) {
                      e.preventDefault();
                      handleSelectOrAddLanguage(codeLangSearch);
                    }
                  }}
                  placeholder="Search or add custom..."
                  autoFocus
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-mono"
                />

                <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
                  {filteredCodeLanguages.map((lang) => {
                    const active = codeLanguage.toLowerCase() === lang.toLowerCase();
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => handleSelectOrAddLanguage(lang)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="truncate">{lang}</span>
                        {active && <span className="text-[10px]">Active</span>}
                      </button>
                    );
                  })}

                  {filteredCodeLanguages.length === 0 && !canAddCustomLanguage && (
                    <p className="px-2.5 py-3 text-[11px] text-slate-400 text-center">
                      Type a language name to add
                    </p>
                  )}
                </div>

                {canAddCustomLanguage && (
                  <button
                    type="button"
                    onClick={() => handleSelectOrAddLanguage(codeLangSearch)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="truncate">+ Add &ldquo;{codeLangSearch.trim()}&rdquo;</span>
                    <span className="text-[10px] text-slate-300">Custom</span>
                  </button>
                )}

                {codeLanguage && (
                  <button
                    type="button"
                    onClick={() => handleSelectOrAddLanguage('')}
                    className="w-full px-2.5 py-1 rounded-lg text-[11px] text-slate-500 hover:text-slate-900 hover:bg-slate-100 text-center transition-colors cursor-pointer"
                  >
                    Clear language
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="text-[11px] font-medium text-slate-500 mr-0.5 shrink-0">Style:</span>
              {CODE_BLOCK_STYLES.map((style) => {
                const active = codeBlockStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onCodeBlockStyleChange?.(style.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[28px] rounded-full text-[11px] font-medium border transition-colors shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border"
                      style={{ backgroundColor: style.swatch, borderColor: style.border }}
                    />
                    <span>{style.label}</span>
                  </button>
                );
              })}
            </div>

            {onCodeBlockColorsChange && (
              <div ref={codeColorsRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setCodeColorsOpen((prev) => !prev)}
                  aria-expanded={codeColorsOpen}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[28px] rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                    codeColorsOpen || hasCustomCodeColors
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 shrink-0" />
                  <span>Colors</span>
                  <span className="inline-flex items-center -space-x-1 ml-0.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/80"
                      style={{ backgroundColor: resolvedCodeColors.bg }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/80"
                      style={{ backgroundColor: resolvedCodeColors.accent }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/80"
                      style={{ backgroundColor: resolvedCodeColors.headerText }}
                    />
                  </span>
                </button>

                {codeColorsOpen && (
                  <div className="fixed inset-x-4 bottom-4 sm:inset-auto sm:bottom-auto sm:absolute sm:right-0 sm:top-full sm:mt-1.5 sm:w-80 max-h-[75vh] overflow-y-auto bg-white rounded-2xl border border-slate-200/90 shadow-xl p-4 sm:p-3.5 z-50 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        Code Block Colors
                      </span>
                      <div className="flex items-center gap-1">
                        {hasCustomCodeColors && (
                          <button
                            type="button"
                            onClick={() => onCodeBlockColorsChange(null)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCodeColorsOpen(false)}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer sm:hidden"
                          aria-label="Close colors menu"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Multi-Color Presets
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {TERMINAL_COLOR_PRESETS.map((preset) => {
                          const isPresetActive =
                            resolvedCodeColors.bg.toLowerCase() === preset.colors.bg.toLowerCase() &&
                            resolvedCodeColors.accent.toLowerCase() === preset.colors.accent.toLowerCase();
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => onCodeBlockColorsChange({ ...preset.colors })}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left text-[11px] font-medium transition-colors cursor-pointer ${
                                isPresetActive
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:border-slate-300'
                              }`}
                            >
                              <span className="inline-flex items-center -space-x-1 shrink-0">
                                <span
                                  className="w-3 h-3 rounded-full border border-white/70"
                                  style={{ backgroundColor: preset.colors.bg }}
                                />
                                <span
                                  className="w-3 h-3 rounded-full border border-white/70"
                                  style={{ backgroundColor: preset.colors.accent }}
                                />
                              </span>
                              <span className="truncate">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-slate-100">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Custom Palette
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { key: 'bg', label: 'Background' },
                            { key: 'headerBg', label: 'Header' },
                            { key: 'text', label: 'Code Text' },
                            { key: 'headerText', label: 'Header Text' },
                            { key: 'border', label: 'Border' },
                            { key: 'accent', label: 'Accent' },
                          ] as Array<{ key: keyof CodeBlockCustomColors; label: string }>
                        ).map(({ key, label }) => {
                          const currentHex = resolvedCodeColors[key];
                          return (
                            <label
                              key={key}
                              className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer"
                            >
                              <span className="text-[11px] font-medium text-slate-700 truncate">
                                {label}
                              </span>
                              <span className="inline-flex items-center gap-1.5 shrink-0">
                                <input
                                  type="color"
                                  value={currentHex}
                                  onChange={(e) => handleUpdateCodeColor(key, e.target.value)}
                                  aria-label={label}
                                  className="w-5 h-5 rounded-md border border-slate-300 bg-transparent p-0 cursor-pointer"
                                />
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contextual Table Editing Bar (Row / Column / Delete Controls) */}
      {isInTable && (
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-b border-slate-200/80 bg-slate-50 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 mr-1">
            <TableIcon className="w-3.5 h-3.5" />
            <span>Table Tools:</span>
          </span>
          <button
            type="button"
            onClick={() => handleTableAction('row-above')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            + Row Above
          </button>
          <button
            type="button"
            onClick={() => handleTableAction('row-below')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            + Row Below
          </button>
          <button
            type="button"
            onClick={() => handleTableAction('col-left')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            + Col Left
          </button>
          <button
            type="button"
            onClick={() => handleTableAction('col-right')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            + Col Right
          </button>
          <button
            type="button"
            onClick={() => handleTableAction('del-row')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            Del Row
          </button>
          <button
            type="button"
            onClick={() => handleTableAction('del-col')}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-medium transition-colors cursor-pointer"
          >
            Del Col
          </button>
          <button
            type="button"
            onClick={() => handleTableAction('del-table')}
            className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-medium transition-colors cursor-pointer ml-auto"
          >
            Delete Table
          </button>
        </div>
      )}

      {/* Insert / Edit Link UI Popup (supports YouTube Thumbnail Video Embed) */}
      {linkPopupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/30 backdrop-blur-[2px] journal-backdrop-enter"
            onClick={() => setLinkPopupOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200/90 shadow-xl p-5 space-y-3.5 journal-modal-enter"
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
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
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
                    placeholder={parsedYouTubeLink ? 'Video caption / title (optional)' : 'Text'}
                    autoFocus
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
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
                    placeholder="Paste a link (https://... or YouTube URL)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                {parsedYouTubeLink ? (
                  <div className="rounded-xl border border-slate-200/90 bg-slate-50 overflow-hidden">
                    <div className="relative aspect-video w-full bg-slate-950">
                      <img
                        src={parsedYouTubeLink.thumbnailUrl}
                        alt={linkText.trim() || 'YouTube video thumbnail'}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <span className="w-10 h-10 rounded-full bg-white/95 text-slate-900 shadow-md flex items-center justify-center">
                          <Play className="w-4 h-4 fill-slate-900 ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 text-white text-[11px] font-medium">
                        <Video className="w-3 h-3 text-rose-400" />
                        <span>YouTube Video</span>
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2 bg-white border-t border-slate-200/70">
                      <span className="text-[11px] text-slate-600 truncate">
                        Embed playable video with thumbnail in your blog
                      </span>
                      <a
                        href={parsedYouTubeLink.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 text-slate-400 hover:text-slate-800 rounded-md shrink-0"
                        data-tooltip="Open on YouTube"
                        aria-label="Open on YouTube"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  parsedLinkPreview && (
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
                        data-tooltip="Open link in new tab" aria-label="Open link in new tab"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )
                )}

                {linkError && (
                  <p className="text-xs text-rose-600 font-medium">{linkError}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div>
                  {editingExistingLink && (
                    <button
                      type="button"
                      onClick={handleRemoveLink}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-full transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Link</span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setLinkPopupOpen(false)}
                    className="px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  {parsedYouTubeLink && !editingExistingLink && (
                    <button
                      type="button"
                      onClick={handleInsertYouTubeVideo}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-full transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-900" />
                      <span>Add Video Card</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!linkUrl.trim()}
                    onClick={handleApplyLink}
                    className="px-4 py-2 sm:py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {parsedYouTubeLink ? 'Insert Link' : 'Apply'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Insert Trusted Cloud Drive / Storage Image UI Popup */}
      {imagePopupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/30 backdrop-blur-[2px] journal-backdrop-enter"
            onClick={() => setImagePopupOpen(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200/90 shadow-xl p-5 sm:p-6 space-y-4 journal-modal-enter"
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-slate-700 shrink-0" />
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                    Insert Cloud Image
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setImagePopupOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Paste a share or direct image link from a trusted cloud drive or storage provider:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Google Drive',
                    'OneDrive',
                    'Dropbox',
                    'iCloud',
                    'Box',
                    'pCloud',
                    'JioCloud',
                    'Zoho',
                    'Firebase / S3 / R2',
                    'Cloudinary / GitHub',
                  ].map((providerName) => (
                    <span
                      key={providerName}
                      className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium"
                    >
                      {providerName}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="relative">
                  <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="url"
                    value={driveLinkInput}
                    onChange={(e) => handleDriveLinkChange(e.target.value)}
                    placeholder="https://drive.google.com/... or https://dropbox.com/..."
                    autoFocus
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="relative">
                  <AlignLeft className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={imageAltInput}
                    onChange={(e) => setImageAltInput(e.target.value)}
                    placeholder="Caption / Alt text (optional)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                {drivePreviewUrl && drivePreviewStatus !== 'error' && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                    {parsedDrivePreview && (
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-medium text-slate-500">
                          Provider: <span className="text-slate-800">{parsedDrivePreview.provider}</span>
                        </span>
                        {drivePreviewStatus === 'loaded' && (
                          <span className="text-[11px] text-emerald-700 font-medium">
                            Preview ready
                          </span>
                        )}
                      </div>
                    )}
                    {drivePreviewStatus === 'loading' && (
                      <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
                        <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-slate-800 animate-spin" />
                        <span>Loading preview from {parsedDrivePreview?.provider || 'cloud'}...</span>
                      </div>
                    )}
                    <img
                      src={drivePreviewUrl}
                      alt={imageAltInput || 'Cloud image preview'}
                      onLoad={() => setDrivePreviewStatus('loaded')}
                      onError={handleDriveImageError}
                      className={`w-full max-h-44 object-contain rounded-lg ${
                        drivePreviewStatus === 'loaded' ? 'block' : 'hidden'
                      }`}
                    />
                  </div>
                )}

                {imageError && (
                  <p className="text-xs text-rose-600 font-medium leading-relaxed">{imageError}</p>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setImagePopupOpen(false)}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={drivePreviewStatus !== 'loaded'}
                  onClick={handleInsertDriveImage}
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                >
                  Insert Image
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Paste Markdown Popup (Bottom Sheet on Mobile, Centered Split/Toggle Dialog on Desktop) */}
      {pasteMdOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6 journal-backdrop-enter"
            onClick={() => setPasteMdOpen(false)}
          >
            <div
              className="w-full sm:max-w-3xl bg-white rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200/90 shadow-2xl max-h-[90dvh] sm:max-h-[85vh] flex flex-col overflow-hidden journal-modal-enter"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setPasteMdOpen(false);
                }
              }}
            >
              {/* Header */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <ClipboardPaste className="w-4 h-4 text-slate-700 shrink-0" />
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      Paste Markdown
                    </h3>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
                    Processed locally on your device — preview Markdown, links &amp; code before inserting
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex items-center bg-slate-100 p-1 rounded-full text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setPasteMdView('write')}
                      className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        pasteMdView === 'write'
                          ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Markdown
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasteMdView('split')}
                      className={`hidden md:inline-flex px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        pasteMdView === 'split'
                          ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Split
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasteMdView('preview')}
                      className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        pasteMdView === 'preview'
                          ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Preview
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPasteMdOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0">
                {pasteMdView === 'split' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
                    <div className="flex flex-col space-y-1.5">
                      <span className="text-[11px] font-medium text-slate-500">
                        Markdown Input
                      </span>
                      <textarea
                        value={pasteMdText}
                        onChange={(e) => setPasteMdText(e.target.value)}
                        placeholder="# Heading&#10;&#10;Paste **Markdown**, `code`, > quotes, or lists here..."
                        autoFocus
                        className="w-full min-h-[280px] flex-1 p-3.5 text-xs font-mono text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-none leading-relaxed"
                      />
                    </div>
                    <div className="flex flex-col space-y-1.5 min-w-0">
                      <span className="text-[11px] font-medium text-slate-500">
                        Rendered Preview
                      </span>
                      <div className="min-h-[280px] flex-1 p-4 rounded-xl border border-slate-200/80 bg-white overflow-y-auto">
                        {pasteMdText.trim() ? (
                          <LexicalContentRenderer
                            content={pasteMdText}
                            codeBlockStyle={codeBlockStyle}
                            codeBlockColors={codeBlockColors}
                            className="text-sm leading-relaxed text-slate-800"
                          />
                        ) : (
                          <p className="text-xs text-slate-400">
                            Paste Markdown on the left to preview rendered formatting
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : pasteMdView === 'preview' ? (
                  <div className="min-h-[240px] sm:min-h-[300px] p-4 rounded-xl border border-slate-200/80 bg-white">
                    {pasteMdText.trim() ? (
                      <LexicalContentRenderer
                        content={pasteMdText}
                        codeBlockStyle={codeBlockStyle}
                        codeBlockColors={codeBlockColors}
                        className="text-sm sm:text-base leading-relaxed text-slate-800"
                      />
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-400">
                        Nothing to preview yet — switch to Markdown to paste your content
                      </p>
                    )}
                  </div>
                ) : (
                  <textarea
                    value={pasteMdText}
                    onChange={(e) => setPasteMdText(e.target.value)}
                    placeholder="# Heading&#10;&#10;Paste **Markdown**, `code`, > quotes, or lists here..."
                    autoFocus
                    className="w-full min-h-[240px] sm:min-h-[300px] p-3.5 text-sm sm:text-xs font-mono text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 resize-y leading-relaxed"
                  />
                )}
              </div>

              {/* Footer (Stacked full-width on Mobile, Inline Split on Desktop) */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 bg-slate-50/60 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!pasteMdText.trim()}
                    onClick={() => handleInsertPastedMarkdown(true)}
                    className="flex-1 sm:flex-none px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    Replace All
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasteMdOpen(false)}
                    className="flex-1 sm:hidden px-3.5 py-2.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-full transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPasteMdOpen(false)}
                    className="hidden sm:inline-flex px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/60 rounded-full transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!pasteMdText.trim()}
                    onClick={() => handleInsertPastedMarkdown(false)}
                    className="w-full sm:w-auto px-5 py-3 sm:py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    Insert at Cursor
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

interface StateSyncPluginProps {
  value: string;
  editorStateJson?: string;
  lastEmittedMarkdownRef: React.MutableRefObject<string | null>;
  lastEmittedJsonRef: React.MutableRefObject<string | null>;
}

const StateSyncPlugin: React.FC<StateSyncPluginProps> = ({
  value,
  editorStateJson,
  lastEmittedMarkdownRef,
  lastEmittedJsonRef,
}) => {
  const [editor] = useLexicalComposerContext();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (
      initializedRef.current &&
      lastEmittedMarkdownRef.current === value &&
      (!editorStateJson || lastEmittedJsonRef.current === editorStateJson)
    ) {
      return;
    }
    initializedRef.current = true;
    lastEmittedMarkdownRef.current = value;
    if (editorStateJson) {
      lastEmittedJsonRef.current = editorStateJson;
      loadGoogleFontsFromEditorState(editorStateJson);
      try {
        const parsed = editor.parseEditorState(editorStateJson);
        editor.setEditorState(parsed);
        return;
      } catch {
        // Fallback to Markdown if JSON fails to parse
      }
    }

    editor.update(() => {
      const root = $getRoot();
      root.clear();
      const nodes = parseMarkdownAndHtmlToLexicalNodes(editor, value || '');
      if (nodes.length > 0) {
        root.append(...nodes);
      } else {
        $convertFromMarkdownString(normalizeMarkdownLineEndings(value || ''), EDITOR_TRANSFORMERS);
      }
    });
  }, [editor, value, editorStateJson, lastEmittedMarkdownRef, lastEmittedJsonRef]);

  return null;
};

interface EditorRefPluginProps {
  editorRef: React.MutableRefObject<LexicalEditorInstance | null>;
}

const EditorRefPlugin: React.FC<EditorRefPluginProps> = ({ editorRef }) => {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    editorRef.current = editor;
    return () => {
      editorRef.current = null;
    };
  }, [editor, editorRef]);
  return null;
};

const KEYWORDS_SET = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'switch', 'case', 'break', 'continue', 'default', 'import', 'export', 'from',
  'async', 'await', 'def', 'class', 'extends', 'implements', 'type', 'interface',
  'enum', 'try', 'catch', 'finally', 'throw', 'new', 'in', 'of', 'as', 'typeof',
  'instanceof', 'void', 'delete', 'yield', 'static', 'public', 'private', 'protected',
  'npm', 'npx', 'pnpm', 'yarn', 'git', 'sudo', 'cd', 'ls', 'echo', 'curl', 'docker', 'kubectl',
]);

const BOOLEANS_SET = new Set(['true', 'false', 'null', 'undefined', 'None', 'True', 'False', 'NaN', 'Infinity']);

const BUILTINS_SET = new Set([
  'JSON', 'Math', 'Promise', 'Object', 'Array', 'String', 'Number', 'Boolean',
  'Date', 'RegExp', 'Error', 'Map', 'Set', 'URL', 'Headers', 'Request', 'Response',
  'console', 'process', 'window', 'document', 'fetch', 'crypto', 'Buffer',
]);

const CODE_TOKEN_REGEX =
  /(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b[A-Z][A-Z0-9_]{2,}\b|\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|default|import|export|from|async|await|def|class|extends|implements|type|interface|enum|try|catch|finally|throw|new|in|of|as|typeof|instanceof|void|delete|yield|static|public|private|protected|true|false|null|undefined|None|True|False|NaN|Infinity|npm|npx|pnpm|yarn|git|sudo|cd|ls|echo|curl|docker|kubectl|JSON|Math|Promise|Object|Array|String|Number|Boolean|Date|RegExp|Error|Map|Set|URL|Headers|Request|Response|console|process|window|document|fetch|crypto|Buffer)\b|\b\d+(?:\.\d+)?\b|--?[a-zA-Z0-9-]+|[a-zA-Z_$][\w$]*(?=\s*:)|[a-zA-Z_$][\w$]*(?=\s*\()|[=<>!+\-*/|&?:]+|[{}()[\].,;])/g;

const tokenizeCodeLine = (line: string): Array<{ text: string; type: string | null }> => {
  if (!line) return [];
  const tokens: Array<{ text: string; type: string | null }> = [];
  let lastIndex = 0;
  CODE_TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CODE_TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), type: null });
    }
    const token = match[0];
    let type: string | null = null;
    if (token.startsWith('//') || token.startsWith('#')) {
      type = 'comment';
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
      type = 'string';
    } else if (KEYWORDS_SET.has(token)) {
      type = 'keyword';
    } else if (BOOLEANS_SET.has(token) || /^\d/.test(token)) {
      type = 'number';
    } else if (BUILTINS_SET.has(token)) {
      type = 'class';
    } else if (/^[A-Z][A-Z0-9_]{2,}$/.test(token)) {
      type = 'constant';
    } else if (token.startsWith('-')) {
      type = 'property';
    } else if (/^[{}()[\].,;]$/.test(token)) {
      type = 'punctuation';
    } else if (/^[=<>!+\-*/|&?:]+$/.test(token)) {
      type = 'operator';
    } else if (match.index + token.length < line.length && /^\s*:/.test(line.slice(match.index + token.length))) {
      type = 'property';
    } else {
      type = 'function';
    }
    tokens.push({ text: token, type });
    lastIndex = CODE_TOKEN_REGEX.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), type: null });
  }
  return tokens;
};

const CodeHighlightPlugin: React.FC = () => {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    return editor.registerNodeTransform(CodeNode, (codeNode) => {
      const rawText = codeNode.getTextContent();
      const lines = rawText.split('\n');
      const expected: Array<{ kind: 'text'; text: string; type: string | null } | { kind: 'br' }> = [];
      lines.forEach((line, idx) => {
        const segs = tokenizeCodeLine(line);
        segs.forEach((seg) => expected.push({ kind: 'text', text: seg.text, type: seg.type }));
        if (idx < lines.length - 1) expected.push({ kind: 'br' });
      });

      const currentChildren = codeNode.getChildren();
      const matches =
        currentChildren.length === expected.length &&
        currentChildren.every((child, i) => {
          const exp = expected[i];
          if (exp.kind === 'br') return $isLineBreakNode(child);
          return (
            $isCodeHighlightNode(child) &&
            child.getTextContent() === exp.text &&
            (child.getHighlightType() || null) === exp.type
          );
        });
      if (matches) return;

      // Preserve cursor offset if selection is inside this CodeNode
      const selection = $getSelection();
      let savedOffset: number | null = null;
      if ($isRangeSelection(selection) && selection.isCollapsed()) {
        const anchorNode = selection.anchor.getNode();
        if (codeNode.isParentOf(anchorNode) || anchorNode === codeNode) {
          let offset = 0;
          for (const child of currentChildren) {
            if (child === anchorNode) {
              offset += selection.anchor.offset;
              savedOffset = offset;
              break;
            }
            offset += $isLineBreakNode(child) ? 1 : child.getTextContentSize();
          }
        }
      }

      codeNode.clear();
      const newNodes = expected.map((item) =>
        item.kind === 'br' ? $createLineBreakNode() : $createCodeHighlightNode(item.text, item.type)
      );
      if (newNodes.length > 0) {
        codeNode.append(...newNodes);
      }

      if (savedOffset !== null) {
        let remaining = savedOffset;
        for (const child of codeNode.getChildren()) {
          if ($isLineBreakNode(child)) {
            if (remaining === 0) {
              child.selectPrevious();
              break;
            }
            remaining -= 1;
          } else {
            const len = child.getTextContentSize();
            if (remaining <= len) {
              child.select(remaining, remaining);
              break;
            }
            remaining -= len;
          }
        }
      }
    });
  }, [editor]);
  return null;
};

const ExitBlockOnOutsideClickPlugin: React.FC = () => {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const attach = (rootElement: HTMLElement | null) => {
      cleanup?.();
      cleanup = undefined;
      if (!rootElement) return;

      const handleMouseDown = (e: MouseEvent) => {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement | null;
        if (!target) return;

        // If user clicked directly inside a code block or table, keep normal editing
        if (target.closest('.journal-code-block, code, pre, table')) return;

        // Only intercept clicks on empty editor space (rootElement itself)
        if (target !== rootElement) return;

        let handled = false;
        editor.update(() => {
          const root = $getRoot();
          const children = root.getChildren();
          if (children.length === 0) return;

          const firstChild = children[0];
          const lastChild = children[children.length - 1];
          const firstElem = editor.getElementByKey(firstChild.getKey());
          const lastElem = editor.getElementByKey(lastChild.getKey());

          // Click above first block when it's a CodeNode or TableNode
          if (
            ($isCodeNode(firstChild) || $isTableNode(firstChild)) &&
            firstElem &&
            e.clientY <= firstElem.getBoundingClientRect().top + 4
          ) {
            const paragraph = $createParagraphNode();
            firstChild.insertBefore(paragraph);
            paragraph.select();
            handled = true;
            return;
          }

          // Click below last block when it's a CodeNode or TableNode
          if (
            ($isCodeNode(lastChild) || $isTableNode(lastChild)) &&
            lastElem &&
            e.clientY >= lastElem.getBoundingClientRect().bottom - 4
          ) {
            const paragraph = $createParagraphNode();
            root.append(paragraph);
            paragraph.select();
            handled = true;
            return;
          }

          // Click in empty margin beside a CodeNode or TableNode
          for (const child of children) {
            if (!$isCodeNode(child) && !$isTableNode(child)) continue;
            const elem = editor.getElementByKey(child.getKey());
            if (!elem) continue;
            const rect = elem.getBoundingClientRect();
            if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
              const next = child.getNextSibling();
              if (next && !$isCodeNode(next) && !$isTableNode(next)) {
                next.selectStart();
              } else {
                const paragraph = $createParagraphNode();
                child.insertAfter(paragraph);
                paragraph.select();
              }
              handled = true;
              return;
            }
          }
        });

        if (handled) {
          e.preventDefault();
          rootElement.focus();
        }
      };

      rootElement.addEventListener('mousedown', handleMouseDown);
      cleanup = () => rootElement.removeEventListener('mousedown', handleMouseDown);
    };

    attach(editor.getRootElement());
    const unregisterRoot = editor.registerRootListener((nextRoot) => {
      attach(nextRoot);
    });

    return () => {
      unregisterRoot();
      cleanup?.();
    };
  }, [editor]);

  return null;
};

export const LexicalEditor: React.FC<LexicalEditorProps> = ({
  value,
  editorStateJson,
  codeBlockStyle = 'obsidian',
  codeBlockColors,
  onChange,
  onEditorStateChange,
  onCodeBlockStyleChange,
  onCodeBlockColorsChange,
  findReplaceContainer,
  placeholder = 'Write your story here... Use # for headings, > for quotes, or the toolbar above.',
  minHeightClassName = 'min-h-[340px]',
  markdownRows = 15,
}) => {
  const lastEmittedMarkdownRef = useRef<string | null>(null);
  const lastEmittedJsonRef = useRef<string | null>(null);
  const lexicalEditorRef = useRef<LexicalEditorInstance | null>(null);
  const richContainerRef = useRef<HTMLDivElement | null>(null);
  const findReplaceBoxRef = useRef<HTMLDivElement | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChangeMq = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChangeMq);
    return () => mq.removeEventListener('change', onChangeMq);
  }, []);

  const [editorMode, setEditorMode] = useState<'rich' | 'markdown'>('rich');
  const [switchModalTarget, setSwitchModalTarget] = useState<'rich' | 'markdown' | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceValue, setReplaceValue] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [highlightTerm, setHighlightTerm] = useState('');
  const [replaceStatus, setReplaceStatus] = useState<string | null>(null);

  const clearTempHighlights = useCallback(() => {
    if (typeof CSS !== 'undefined' && 'highlights' in CSS) {
      (CSS as unknown as { highlights: Map<string, unknown> }).highlights.delete('journal-find');
    }
  }, []);

  const closeFindReplace = useCallback(() => {
    setFindReplaceOpen(false);
    setHighlightTerm('');
    setReplaceStatus(null);
    clearTempHighlights();
  }, [clearTempHighlights]);

  // Apply temporary light-yellow CSS Custom Highlights inside Rich Text editor
  useEffect(() => {
    if (!findReplaceOpen || editorMode !== 'rich') {
      clearTempHighlights();
      return;
    }

    const activeTerm = findQuery || highlightTerm;
    const container = richContainerRef.current;
    if (!activeTerm || !container || typeof CSS === 'undefined' || !('highlights' in CSS) || typeof Highlight === 'undefined') {
      clearTempHighlights();
      return;
    }

    const ranges: Range[] = [];
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const needle = matchCase ? activeTerm : activeTerm.toLowerCase();

    let node = walker.nextNode();
    while (node) {
      const text = node.textContent || '';
      const haystack = matchCase ? text : text.toLowerCase();
      let idx = haystack.indexOf(needle);
      while (idx !== -1) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + needle.length);
        ranges.push(range);
        idx = haystack.indexOf(needle, idx + Math.max(1, needle.length));
      }
      node = walker.nextNode();
    }

    const highlightsMap = (CSS as unknown as { highlights: Map<string, unknown> }).highlights;
    if (ranges.length > 0) {
      highlightsMap.set('journal-find', new Highlight(...ranges));
    } else {
      highlightsMap.delete('journal-find');
    }
  }, [findReplaceOpen, editorMode, findQuery, highlightTerm, matchCase, value, clearTempHighlights]);

  useEffect(() => {
    return () => clearTempHighlights();
  }, [clearTempHighlights]);

  const matchCount = (() => {
    const q = findQuery;
    if (!q) return 0;
    const source = value || '';
    const haystack = matchCase ? source : source.toLowerCase();
    const needle = matchCase ? q : q.toLowerCase();
    let count = 0;
    let idx = haystack.indexOf(needle);
    while (idx !== -1) {
      count++;
      idx = haystack.indexOf(needle, idx + Math.max(1, needle.length));
    }
    return count;
  })();

  const handleReplace = (replaceAll: boolean) => {
    if (!findQuery) return;

    if (editorMode === 'markdown') {
      const source = value || '';
      const flags = matchCase ? (replaceAll ? 'g' : '') : (replaceAll ? 'gi' : 'i');
      const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, flags);
      const matches = source.match(new RegExp(escaped, matchCase ? 'g' : 'gi'));
      if (!matches || matches.length === 0) {
        setReplaceStatus('No matches found');
        return;
      }
      const next = source.replace(regex, replaceValue);
      onChange(next);
      onEditorStateChange?.('');
      const replacedCount = replaceAll ? matches.length : 1;
      setHighlightTerm(replaceValue);
      setReplaceStatus(`Replaced ${replacedCount} ${replacedCount === 1 ? 'match' : 'matches'}`);
      return;
    }

    const editor = lexicalEditorRef.current;
    if (!editor) return;

    let replacedCount = 0;
    editor.update(() => {
      const textNodes = $getRoot().getAllTextNodes();
      const needle = matchCase ? findQuery : findQuery.toLowerCase();

      for (const textNode of textNodes) {
        const text = textNode.getTextContent();
        const haystack = matchCase ? text : text.toLowerCase();
        if (!haystack.includes(needle)) continue;

        if (replaceAll) {
          const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(escaped, matchCase ? 'g' : 'gi');
          const localMatches = text.match(regex);
          if (localMatches) {
            replacedCount += localMatches.length;
            textNode.setTextContent(text.replace(regex, replaceValue));
          }
        } else {
          const idx = haystack.indexOf(needle);
          if (idx !== -1) {
            const nextText = text.slice(0, idx) + replaceValue + text.slice(idx + findQuery.length);
            textNode.setTextContent(nextText);
            replacedCount = 1;
            break;
          }
        }
      }
    });

    if (replacedCount > 0) {
      setHighlightTerm(replaceValue);
      setReplaceStatus(`Replaced ${replacedCount} ${replacedCount === 1 ? 'match' : 'matches'}`);
    } else {
      setReplaceStatus('No matches found');
    }
  };

  const handleRequestModeSwitch = (target: 'rich' | 'markdown') => {
    if (target === editorMode) return;
    if (!value.trim()) {
      setEditorMode(target);
      return;
    }
    setBackupNotice(null);
    setSwitchModalTarget(target);
  };

  const handleBackupText = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
    } catch {
      // Clipboard may be unavailable; file download still runs
    }
    const blob = new Blob([value], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `journal-backup-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupNotice('Backup copied to clipboard & downloaded (.md)');
  };

  const handleClearAndSwitch = () => {
    if (!switchModalTarget) return;
    lastEmittedMarkdownRef.current = '';
    lastEmittedJsonRef.current = '';
    onChange('');
    onEditorStateChange?.('');
    setEditorMode(switchModalTarget);
    setSwitchModalTarget(null);
    setBackupNotice(null);
  };

  const handleConvertAndContinue = () => {
    if (!switchModalTarget) return;
    if (switchModalTarget === 'markdown') {
      // Clear rich editor_state so Preview & Reader render pure Markdown
      lastEmittedJsonRef.current = '';
      onEditorStateChange?.('');
    } else {
      // Force StateSyncPlugin to parse Markdown into Lexical Rich Text
      lastEmittedJsonRef.current = '';
      lastEmittedMarkdownRef.current = null;
      onEditorStateChange?.('');
    }
    setEditorMode(switchModalTarget);
    setSwitchModalTarget(null);
    setBackupNotice(null);
  };

  const initialConfig = {
    namespace: 'JournalLexicalEditor',
    theme: editorTheme,
    onError: (error: Error) => {
      console.error('Lexical editor error:', error);
    },
    nodes: LEXICAL_NODES,
  };

  const handleEditorChange = (editorState: EditorState) => {
    editorState.read(() => {
      const markdown = $convertToMarkdownString(EDITOR_TRANSFORMERS);
      lastEmittedMarkdownRef.current = markdown;
      onChange(markdown);
    });
    if (onEditorStateChange) {
      const json = JSON.stringify(editorState.toJSON());
      lastEmittedJsonRef.current = json;
      onEditorStateChange(json);
    }
  };

  return (
    <div className="relative bg-white border border-slate-200/80 rounded-2xl focus-within:ring-2 focus-within:ring-slate-900/10 transition-shadow">
      {editorMode === 'rich' ? (
        <LexicalComposer initialConfig={initialConfig}>
          <ToolbarPlugin
            editorMode={editorMode}
            onRequestModeSwitch={handleRequestModeSwitch}
            findReplaceOpen={findReplaceOpen}
            onToggleFindReplace={() => {
              if (findReplaceOpen) closeFindReplace();
              else setFindReplaceOpen(true);
            }}
            codeBlockStyle={codeBlockStyle}
            codeBlockColors={codeBlockColors}
            onCodeBlockStyleChange={onCodeBlockStyleChange}
            onCodeBlockColorsChange={onCodeBlockColorsChange}
          />
          <div
            ref={richContainerRef}
            data-code-style={codeBlockStyle}
            style={getCodeStyleCssVars(codeBlockColors)}
            className={`relative ${minHeightClassName}`}
          >
            <RichTextPlugin
              contentEditable={
                <ContentEditable className={`${minHeightClassName} p-4 sm:p-5 text-sm sm:text-base text-slate-800 focus:outline-none leading-relaxed`} />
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
            <LinkPlugin
          validateUrl={isSafeLinkUrl}
          attributes={{ target: '_blank', rel: 'noopener noreferrer' }}
        />
            <TablePlugin hasCellMerge={false} hasCellBackgroundColor={true} hasTabHandler={true} />
            <CodeHighlightPlugin />
            <ExitBlockOnOutsideClickPlugin />
            <MarkdownShortcutPlugin transformers={EDITOR_TRANSFORMERS} />
            <OnChangePlugin onChange={handleEditorChange} ignoreSelectionChange />
            <EditorRefPlugin editorRef={lexicalEditorRef} />
            <StateSyncPlugin
              value={value}
              editorStateJson={editorStateJson}
              lastEmittedMarkdownRef={lastEmittedMarkdownRef}
              lastEmittedJsonRef={lastEmittedJsonRef}
            />
          </div>
        </LexicalComposer>
      ) : (
        <div>
          <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200/80 bg-slate-50/95 backdrop-blur-md rounded-t-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <FileText className="w-4 h-4 text-slate-700" />
              <span className="font-semibold text-slate-800">Markdown Mode</span>
              <span className="hidden sm:inline text-slate-400">
                • Supports # headings, **bold**, *italic*, &gt; quotes, lists, code &amp; links
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-find-replace-toggle="true"
                onClick={() => {
                  if (findReplaceOpen) closeFindReplace();
                  else setFindReplaceOpen(true);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  findReplaceOpen
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Search className="w-3 h-3" />
                <span>Find &amp; Replace</span>
              </button>
              <div className="inline-flex items-center bg-slate-200/70 p-0.5 rounded-full text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => handleRequestModeSwitch('rich')}
                  className="px-2.5 py-1 rounded-full text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Rich Text
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestModeSwitch('markdown')}
                  className="px-2.5 py-1 rounded-full bg-white text-slate-900 font-semibold shadow-2xs transition-colors"
                >
                  Markdown
                </button>
              </div>
            </div>
          </div>
          <textarea
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              onEditorStateChange?.('');
            }}
            rows={markdownRows}
            placeholder="# Heading&#10;&#10;Write your story in Markdown... Use **bold**, *italic*, > quote, or ![caption](url)."
            className="w-full p-4 sm:p-5 text-sm sm:text-base font-mono text-slate-800 bg-white rounded-b-2xl focus:outline-none leading-relaxed resize-y"
          />
        </div>
      )}

      {/* Find & Replace Pop Box: Desktop Right Sidebar vs Mobile Floating */}
      {findReplaceOpen && (() => {
        const useDesktopSlot = Boolean(isDesktop && findReplaceContainer);
        const panel = (
          <div
            ref={findReplaceBoxRef}
            className={
              useDesktopSlot
                ? 'w-full bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3'
                : 'absolute right-3 top-14 z-30 w-80 max-w-[calc(100%-1.5rem)] bg-white rounded-2xl border border-slate-200/90 shadow-xl p-4 space-y-3'
            }
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                closeFindReplace();
              }
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="text-xs font-semibold text-slate-900">Find &amp; Replace</h3>
              </div>
              <button
                type="button"
                onClick={closeFindReplace}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
                aria-label="Close Find & Replace"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={findQuery}
                  onChange={(e) => {
                    setFindQuery(e.target.value);
                    setHighlightTerm('');
                    setReplaceStatus(null);
                  }}
                  placeholder="Find text..."
                  autoFocus
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setMatchCase((p) => !p)}
                  data-tooltip="Match Case" aria-label="Match Case"
                  className={`px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                    matchCase
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Aa
                </button>
              </div>

              <input
                type="text"
                value={replaceValue}
                onChange={(e) => setReplaceValue(e.target.value)}
                placeholder="Replace with..."
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>
                {findQuery
                  ? `${matchCount} ${matchCount === 1 ? 'match' : 'matches'}`
                  : 'Type words to highlight in yellow'}
              </span>
              {replaceStatus && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-200/80 text-slate-900 font-medium">
                  {replaceStatus}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!findQuery || matchCount === 0}
                onClick={() => handleReplace(false)}
                className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors disabled:opacity-40"
              >
                Replace
              </button>
              <button
                type="button"
                disabled={!findQuery || matchCount === 0}
                onClick={() => handleReplace(true)}
                className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-lg transition-colors disabled:opacity-40"
              >
                Replace All
              </button>
            </div>
          </div>
        );

        return useDesktopSlot && findReplaceContainer
          ? createPortal(panel, findReplaceContainer)
          : panel;
      })()}

      {/* Mode Switch Confirmation & Backup Modal */}
      {switchModalTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[2px]"
          onClick={() => setSwitchModalTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {switchModalTarget === 'markdown'
                    ? 'Switch to Markdown Editor?'
                    : 'Switch to Rich Text Editor?'}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {switchModalTarget === 'markdown'
                    ? 'You already started writing in Rich Text. Custom fonts, sizes, and colors are not kept in plain Markdown. Back up your text, clear the editor, or convert locally and continue.'
                    : 'You already have Markdown text. Convert your Markdown into Rich Text locally, or back up and clear the editor before switching.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwitchModalTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {backupNotice && (
              <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-2">
                {backupNotice}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void handleBackupText()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <Copy className="w-3.5 h-3.5" />
                <span>Backup Text (Copy &amp; Download .md)</span>
              </button>

              <button
                type="button"
                onClick={handleConvertAndContinue}
                className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-xl transition-colors"
              >
                {switchModalTarget === 'markdown'
                  ? 'Convert to Markdown & Continue'
                  : 'Convert Markdown to Rich Text & Continue'}
              </button>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClearAndSwitch}
                  className="flex-1 px-4 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition-colors"
                >
                  Clear &amp; Switch
                </button>
                <button
                  type="button"
                  onClick={() => setSwitchModalTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface LexicalContentRendererProps {
  content: string;
  editorStateJson?: string;
  codeBlockStyle?: CodeBlockStyle;
  codeBlockColors?: CodeBlockCustomColors | null;
  className?: string;
}

const ReadOnlySyncPlugin: React.FC<LexicalContentRendererProps> = ({ content, editorStateJson }) => {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    if (editorStateJson) {
      loadGoogleFontsFromEditorState(editorStateJson);
      try {
        const parsed = editor.parseEditorState(editorStateJson);
        editor.setEditorState(parsed);
        return;
      } catch {
        // Fall back to Markdown
      }
    }
    editor.update(() => {
      const root = $getRoot();
      root.clear();
      const nodes = parseMarkdownAndHtmlToLexicalNodes(editor, content || '');
      if (nodes.length > 0) {
        root.append(...nodes);
      } else {
        $convertFromMarkdownString(normalizeMarkdownLineEndings(content || ''), EDITOR_TRANSFORMERS);
      }
    });
  }, [editor, content, editorStateJson]);
  return null;
};

export const LexicalContentRenderer: React.FC<LexicalContentRendererProps> = ({
  content,
  editorStateJson,
  codeBlockStyle = 'obsidian',
  codeBlockColors,
  className = 'text-base sm:text-lg leading-relaxed text-slate-800',
}) => {
  const initialConfig = {
    namespace: 'JournalLexicalReader',
    editable: false,
    theme: editorTheme,
    onError: (error: Error) => {
      console.error('Lexical reader error:', error);
    },
    nodes: LEXICAL_NODES,
  };

  return (
    <div
      data-code-style={codeBlockStyle}
      style={getCodeStyleCssVars(codeBlockColors)}
      className="overflow-x-auto"
    >
      <LexicalComposer initialConfig={initialConfig}>
        <RichTextPlugin
          contentEditable={<ContentEditable className={`focus:outline-none ${className}`} />}
          placeholder={null}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <LinkPlugin
          validateUrl={isSafeLinkUrl}
          attributes={{ target: '_blank', rel: 'noopener noreferrer' }}
        />
        <CodeHighlightPlugin />
        <ReadOnlySyncPlugin content={content} editorStateJson={editorStateJson} />
      </LexicalComposer>
    </div>
  );
};
