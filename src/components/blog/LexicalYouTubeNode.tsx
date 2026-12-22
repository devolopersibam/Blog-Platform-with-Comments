import React, { useEffect, useState } from 'react';
import {
  DecoratorNode,
  DOMConversionMap,
  DOMConversionOutput,
  DOMExportOutput,
  LexicalNode,
  NodeKey,
  SerializedLexicalNode,
  Spread,
  $getNodeByKey,
} from 'lexical';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { TextMatchTransformer } from '@lexical/markdown';
import { ExternalLink, Play, Trash2, Video } from 'lucide-react';

export interface YouTubePayload {
  videoId: string;
  title?: string;
  key?: NodeKey;
}

export type SerializedYouTubeNode = Spread<
  {
    videoId: string;
    title?: string;
  },
  SerializedLexicalNode
>;

const SAFE_YT_ID = /^[A-Za-z0-9_-]{11}$/;

const YouTubeComponent: React.FC<{
  videoId: string;
  title: string;
  nodeKey: NodeKey;
}> = ({ videoId, title, nodeKey }) => {
  const [editor] = useLexicalComposerContext();
  const isEditable = editor.isEditable();
  const [playing, setPlaying] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );
  const [thumbSrc, setThumbSrc] = useState(
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => {
      setIsMobileView(e.matches);
      if (e.matches) {
        setPlaying(false);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node) {
        node.remove();
      }
    });
  };

  if (!SAFE_YT_ID.test(videoId)) return null;

  const thumbnailContent = (
    <>
      <img
        src={thumbSrc}
        alt={title || 'YouTube video thumbnail'}
        onError={() => {
          const fallback = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
          if (thumbSrc !== fallback) setThumbSrc(fallback);
        }}
        className="absolute inset-0 w-full h-full object-cover m-0"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors flex items-center justify-center">
        <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/95 text-slate-900 shadow-sm flex items-center justify-center">
          <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-900 ml-0.5" strokeWidth={1.5} />
        </span>
      </div>
      <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-black/75 text-white text-xs font-medium">
        <Video className="w-4 h-4 text-white/85" strokeWidth={1.5} />
        <span>
          {isEditable
            ? 'YouTube video'
            : isMobileView
              ? 'Open in YouTube'
              : 'Play video'}
        </span>
      </span>
    </>
  );

  return (
    <figure className="not-prose my-6 relative group w-full rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs">
      <div className="journal-youtube-frame">
        {playing && !isEditable && !isMobileView ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
            title={title || 'YouTube video player'}
            className="w-full aspect-video block border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : !isEditable && isMobileView ? (
          <a
            href={youtubeWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${title || 'YouTube video'} in YouTube`}
            className="relative w-full aspect-video block p-0 bg-neutral-950 text-left cursor-pointer"
          >
            {thumbnailContent}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (!isEditable) setPlaying(true);
            }}
            aria-label={isEditable ? 'YouTube video preview' : `Play ${title || 'YouTube video'}`}
            className={`relative w-full aspect-video block p-0 bg-neutral-950 text-left ${isEditable ? 'cursor-default' : 'cursor-pointer'}`}
          >
            {thumbnailContent}
          </button>
        )}
      </div>

      {isEditable && (
        <button
          type="button"
          onClick={handleRemove}
          className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-white/95 text-slate-700 hover:text-rose-600 border border-slate-200/80 shadow-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-rose-50 cursor-pointer"
          data-tooltip="Remove video"
          data-tooltip-pos="bottom"
          aria-label="Remove video"
        >
          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
        </button>
      )}

      <figcaption className="px-4 py-3 text-xs bg-white border-t border-slate-200/70 flex items-center justify-between gap-3">
        <span className="truncate font-medium text-slate-800">
          {title || 'YouTube video'}
        </span>
        <a
          href={youtubeWatchUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 shrink-0 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <span>Watch on YouTube</span>
          <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
        </a>
      </figcaption>
    </figure>
  );
};

export class YouTubeNode extends DecoratorNode<React.ReactElement> {
  __videoId: string;
  __title: string;

  static getType(): string {
    return 'youtube';
  }

  static clone(node: YouTubeNode): YouTubeNode {
    return new YouTubeNode(node.__videoId, node.__title, node.__key);
  }

  static importJSON(serializedNode: SerializedYouTubeNode): YouTubeNode {
    return $createYouTubeNode({
      videoId: serializedNode.videoId,
      title: serializedNode.title || '',
    });
  }

  static importDOM(): DOMConversionMap | null {
    return {
      iframe: () => ({
        conversion: (domNode: Node): DOMConversionOutput | null => {
          const iframe = domNode as HTMLIFrameElement;
          const src = iframe.getAttribute('src') || '';
          const match = src.match(/youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})/);
          if (!match) return null;
          return {
            node: $createYouTubeNode({
              videoId: match[1],
              title: iframe.getAttribute('title') || '',
            }),
          };
        },
        priority: 1,
      }),
    };
  }

  constructor(videoId: string, title = '', key?: NodeKey) {
    super(key);
    this.__videoId = videoId;
    this.__title = title;
  }

  exportJSON(): SerializedYouTubeNode {
    return {
      videoId: this.__videoId,
      title: this.__title,
      type: 'youtube',
      version: 1,
    };
  }

  exportDOM(): DOMExportOutput {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('src', `https://www.youtube-nocookie.com/embed/${this.__videoId}`);
    if (this.__title) iframe.setAttribute('title', this.__title);
    return { element: iframe };
  }

  createDOM(): HTMLElement {
    const div = document.createElement('div');
    div.style.width = '100%';
    return div;
  }

  updateDOM(): false {
    return false;
  }

  getTextContent(): string {
    return `https://www.youtube.com/watch?v=${this.__videoId}`;
  }

  decorate(): React.ReactElement {
    return (
      <YouTubeComponent
        videoId={this.__videoId}
        title={this.__title}
        nodeKey={this.getKey()}
      />
    );
  }
}

export function $createYouTubeNode({ videoId, title = '', key }: YouTubePayload): YouTubeNode {
  return new YouTubeNode(videoId, title, key);
}

export function $isYouTubeNode(node: LexicalNode | null | undefined): node is YouTubeNode {
  return node instanceof YouTubeNode;
}

export const YOUTUBE_TRANSFORMER: TextMatchTransformer = {
  dependencies: [YouTubeNode],
  export: (node) => {
    if (!$isYouTubeNode(node)) return null;
    return `@[youtube:${node.__title}](${node.__videoId})`;
  },
  importRegExp: /@\[youtube:([^\]]*)\]\(([A-Za-z0-9_-]{11})\)/,
  regExp: /@\[youtube:([^\]]*)\]\(([A-Za-z0-9_-]{11})\)$/,
  replace: (textNode, match) => {
    const [, title, videoId] = match;
    const ytNode = $createYouTubeNode({ videoId, title });
    textNode.replace(ytNode);
  },
  trigger: ')',
  type: 'text-match',
};
