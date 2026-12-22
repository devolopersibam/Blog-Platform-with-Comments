import React from 'react';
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
import { Trash2 } from 'lucide-react';
import { isSafeImageUrl } from '../../lib/media';

export interface ImagePayload {
  altText: string;
  src: string;
  key?: NodeKey;
}

export type SerializedImageNode = Spread<
  {
    altText: string;
    src: string;
  },
  SerializedLexicalNode
>;

const ImageComponent: React.FC<{
  src: string;
  altText: string;
  nodeKey: NodeKey;
}> = ({ src, altText, nodeKey }) => {
  const [editor] = useLexicalComposerContext();
  const isEditable = editor.isEditable();

  const handleRemove = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node) {
        node.remove();
      }
    });
  };

  return (
    <figure className="my-4 relative group rounded-2xl border border-slate-200/80 bg-slate-50">
      <div className={`overflow-hidden ${altText ? 'rounded-t-2xl' : 'rounded-2xl'}`}>
        <img
          src={src}
          alt={altText || 'Article image'}
          className="w-full max-h-[480px] object-contain mx-auto bg-slate-50"
          loading="lazy"
        />
      </div>
      {isEditable && (
        <button
          type="button"
          onClick={handleRemove}
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/95 text-rose-600 border border-slate-200/90 shadow-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-rose-50 cursor-pointer"
          data-tooltip="Remove image"
          data-tooltip-pos="bottom"
          aria-label="Remove image"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
      {altText && (
        <figcaption className="px-4 py-2 text-xs text-slate-600 border-t border-slate-200/60 bg-white rounded-b-2xl">
          {altText}
        </figcaption>
      )}
    </figure>
  );
};

export class ImageNode extends DecoratorNode<React.ReactElement> {
  __src: string;
  __altText: string;

  static getType(): string {
    return 'image';
  }

  static clone(node: ImageNode): ImageNode {
    return new ImageNode(node.__src, node.__altText, node.__key);
  }

  static importJSON(serializedNode: SerializedImageNode): ImageNode {
    return $createImageNode({
      altText: serializedNode.altText,
      src: serializedNode.src,
    });
  }

  static importDOM(): DOMConversionMap | null {
    return {
      img: () => ({
        conversion: (domNode: Node): DOMConversionOutput | null => {
          const img = domNode as HTMLImageElement;
          const src = img.getAttribute('src') || '';
          if (!isSafeImageUrl(src)) return null;
          return {
            node: $createImageNode({
              src,
              altText: img.getAttribute('alt') || '',
            }),
          };
        },
        priority: 0,
      }),
    };
  }

  constructor(src: string, altText = '', key?: NodeKey) {
    super(key);
    this.__src = src;
    this.__altText = altText;
  }

  exportJSON(): SerializedImageNode {
    return {
      altText: this.__altText,
      src: this.__src,
      type: 'image',
      version: 1,
    };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('img');
    element.setAttribute('src', this.__src);
    element.setAttribute('alt', this.__altText);
    return { element };
  }

  createDOM(): HTMLElement {
    const div = document.createElement('div');
    return div;
  }

  updateDOM(): false {
    return false;
  }

  getSrc(): string {
    return this.__src;
  }

  getAltText(): string {
    return this.__altText;
  }

  decorate(): React.ReactElement {
    return <ImageComponent src={this.__src} altText={this.__altText} nodeKey={this.__key} />;
  }
}

export function $createImageNode({ altText, src, key }: ImagePayload): ImageNode {
  return new ImageNode(src, altText, key);
}

export function $isImageNode(node: LexicalNode | null | undefined): node is ImageNode {
  return node instanceof ImageNode;
}

export const IMAGE_TRANSFORMER: TextMatchTransformer = {
  dependencies: [ImageNode],
  export: (node) => {
    if (!$isImageNode(node)) return null;
    return `![${node.getAltText()}](${node.getSrc()})`;
  },
  importRegExp: /!(?:\[([^[]*)\])(?:\(([^(]+)\))/,
  regExp: /!(?:\[([^[]*)\])(?:\(([^(]+)\))$/,
  replace: (textNode, match) => {
    const [, altText, src] = match;
    if (!isSafeImageUrl(src)) return;
    const imageNode = $createImageNode({ altText, src });
    textNode.replace(imageNode);
  },
  trigger: ')',
  type: 'text-match',
};
