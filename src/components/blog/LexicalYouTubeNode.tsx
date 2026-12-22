import React, { useState } from 'react';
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
import { Play, Trash2, Video } from 'lucide-react';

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
  const [thumbSrc, setThumbSrc] = useState(
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
  );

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

  return (
    <figure className="not-prose my-6 relative group w-full rounded-xl border border-slate-900/10 bg-neutral-950 overflow-hidden shadow-xs">
      <div
        className="relative w-full h-0 overflow-hidden bg-neutral-950"
        style={{ paddingBottom: '56.25%' }}
      >
        {playing && !isEditable ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`}
            title={title || 'YouTube video player'}
            width="100%"
            height="100%"
            className="absolute inset-0 w-full h-full border-0 block"
            style={{ width: '100%', height: '100%' }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              if (!isEditable) setPlaying(true);
            }}
            aria-label={isEditable ? 'YouTube video preview' : `Play ${title || 'YouTube video'}`}
            className={`absolute inset-0 w-full h-full block p-0 border-0 bg-neutral-950 text-left ${isEditable ? 'cursor-default' : 'cursor-pointer'}`}
          >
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
              <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/95 text-neutral-900 shadow-sm flex items-center justify-center">
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-neutral-900 ml-0.5" strokeWidth={1.5} />
              </span>
            </div>
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-black/75 text-white text-xs font-medium">
              <Video className="w-4 h-4 text-white/80" strokeWidth={1.5} />
              <span>{isEditable ? 'YouTube video' : 'Play video'}</span>
            </span>
          </button>
        )}
      </div>

      {isEditable && (
        <button
          type="button"
          onClick={handleRemove}
          className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-white/95 text-neutral-700 hover:text-rose-600 border border-slate-900/10 shadow-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-rose-50 cursor-pointer"
          data-tooltip="Remove video"
          data-tooltip-pos="bottom"
          aria-label="Remove video"
        >
          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
        </button>
      )}

      {title && (
        <figcaption className="px-4 py-2.5 text-xs text-slate-600 border-t border-slate-900/10 bg-slate-50/70">
          {title}
        </figcaption>
      )}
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
