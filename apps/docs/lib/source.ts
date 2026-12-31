import { loader } from 'fumadocs-core/source';
import { defineDocs } from 'fumadocs-mdx/macro';
import * as lucide from 'lucide-react';
import { type ComponentType, createElement } from 'react';

const docs = defineDocs({
  dir: 'content/docs',
});

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: '/docs',
  icon(name) {
    if (typeof name !== 'string') return;
    const Icon = (lucide as Record<string, unknown>)[name];
    if (Icon) return createElement(Icon as ComponentType);
  },
});
