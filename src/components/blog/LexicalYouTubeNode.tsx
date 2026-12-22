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
    <figure className="my-5 relative group rounded-2xl border border-slate-200/80 bg-slate-950">
      <div className={`relative aspect-video w-full overflow-hidden bg-slate-950 ${title ? 'rounded-t-2xl' : 'rounded-2xl'}`}>
        {playing && !isEditable ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={title || 'YouTube video player'}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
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
            className={`relative w-full h-full block text-left ${isEditable ? 'cursor-default' : 'cursor-pointer'}`}
          >
            <img
              src={thumbSrc}
              alt={title || 'YouTube video thumbnail'}
              onError={() => {
                const fallback = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
                if (thumbSrc !== fallback) setThumbSrc(fallback);
              }}
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors flex items-center justify-center">
              <span className="w-14 h-14 rounded-full bg-white/95 text-slate-900 shadow-lg flex items-center justify-center transition-transform group-hover:scale-105">
                <Play className="w-6 h-6 fill-slate-900 ml-0.5" />
              </span>
            </div>
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-medium backdrop-blur-xs">
              <Video className="w-3.5 h-3.5 text-rose-400" />
              <span>{isEditable ? 'YouTube Video (plays in article)' : 'Click to play'}</span>
            </span>
          </button>
        )}
      </div>

      {isEditable && (
        <button
          type="button"
          onClick={handleRemove}
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/95 text-rose-600 border border-slate-200/90 shadow-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-rose-50 cursor-pointer"
          data-tooltip="Remove video"
          data-tooltip-pos="bottom"
          aria-label="Remove video"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      {title && (
        <figcaption className="px-4 py-2.5 text-xs text-slate-600 border-t border-slate-200/60 bg-white rounded-b-2xl">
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
    return document.createElement('div');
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
