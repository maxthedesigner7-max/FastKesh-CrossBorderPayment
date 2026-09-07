import { isValidElement } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import MermaidDiagram from './MermaidDiagram';

/** Pull the plain text out of a React children tree. */
function textOf(node: ReactNode): string {
  if (node == null || node === false) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) {
    return textOf((node.props as { children?: ReactNode }).children);
  }
  return '';
}

const components: Components = {
  a({ href = '', children }) {
    const mdLink = href.match(/^([\w-]+)\.md(#.+)?$/);
    if (mdLink) {
      return <Link to={`/docs/${mdLink[1]}${mdLink[2] ?? ''}`}>{children}</Link>;
    }
    if (href.startsWith('#')) {
      return <a href={href}>{children}</a>;
    }
    if (/^https?:\/\//.test(href)) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );
    }
    return <a href={href}>{children}</a>;
  },

  pre({ children }) {
    const child = Array.isArray(children) ? children[0] : children;
    let lang = '';
    if (isValidElement<ComponentPropsWithoutRef<'code'>>(child)) {
      const className = child.props.className ?? '';
      if (className.includes('language-mermaid')) {
        return <MermaidDiagram chart={textOf(child.props.children).trim()} />;
      }
      const m = className.match(/language-([\w-]+)/);
      if (m) lang = m[1];
    }
    return (
      <div className="doc-code">
        {lang && <span className="doc-code-lang">{lang}</span>}
        <pre className="doc-pre">{children}</pre>
      </div>
    );
  },

  table({ children }) {
    return (
      <div className="doc-table-wrap">
        <table>{children}</table>
      </div>
    );
  },
};

export default function DocMarkdown({ content }: { content: string }) {
  return (
    <div className="doc-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, [rehypeAutolinkHeadings, { behavior: 'wrap' }]]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
