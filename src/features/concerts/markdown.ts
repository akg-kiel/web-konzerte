import type { RootContent } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';

import { factualText, safeUrl } from './content.ts';

export type ConcertNode =
  | string
  | {
      tag: 'strong' | 'em' | 'a' | 'p' | 'ul' | 'ol' | 'li';
      children: ConcertNode[];
      href?: string;
      start?: number;
    };

// Only these elements reach the Astro template. Never pass through HTML or embed remote media.
function concertNode(node: RootContent): ConcertNode {
  if (node.type === 'break') return '\n';
  if (node.type === 'thematicBreak') return '---';
  if ('value' in node) return node.value;
  if (!('children' in node)) return '';

  const children = node.children.map(concertNode);
  switch (node.type) {
    case 'paragraph':
      return { tag: 'p', children };
    case 'strong':
      return { tag: 'strong', children };
    case 'emphasis':
      return { tag: 'em', children };
    case 'list':
      return node.ordered
        ? { tag: 'ol', children, start: node.start ?? 1 }
        : { tag: 'ul', children };
    case 'listItem':
      return { tag: 'li', children };
    case 'link': {
      const href = safeUrl(node.url);
      return href ? { tag: 'a', children, href } : textContent(children);
    }
    default:
      return textContent(children);
  }
}

function textContent(nodes: ConcertNode[], separator = ''): string {
  return nodes
    .map((node) => {
      if (typeof node === 'string') return node;
      const list = node.tag === 'ul' || node.tag === 'ol' || node.tag === 'li';
      return textContent(node.children, list ? '\n' : '');
    })
    .join(separator);
}

export function concertMarkdown(value: string) {
  // Most calendar fields are plain text. Don't build syntax trees for the entire archive.
  if (!/[*_[<]|^[ \t]*(?:[-+]|\d+[.)])\s/m.test(value)) return { text: factualText(value) };

  // Keep in-word stars and standalone CT separators literal.
  const source = value
    .trim()
    .replaceAll(/(?<=[\p{L}\p{N}])\*(?=[\p{L}\p{N}])/gu, '\\*')
    .replaceAll(/^\\?---$/gm, '\\$&');
  // CT entities are already decoded. Reference definitions could hide bracketed template prompts.
  const tree = fromMarkdown(source, {
    extensions: [{ disable: { null: ['characterReference', 'definition'] } }]
  });
  const nodes = tree.children.map(concertNode);
  // Check for template prompts after parsing so [label](https://…) is not mistaken for one.
  const text = factualText(textContent(nodes, '\n\n'));
  if (!text) return { text };
  const [first] = nodes;
  const content =
    nodes.length === 1 && typeof first !== 'string' && first.tag === 'p' ? first.children : nodes;
  return { text, content };
}
