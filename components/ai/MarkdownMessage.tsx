'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { Copy, Check, ExternalLink } from 'lucide-react';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';

function extractTextFromChildren(children: React.ReactNode): string {
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(extractTextFromChildren).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return extractTextFromChildren(children.props.children);
  }
  return '';
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const langMatch = /language-([a-zA-Z0-9_+-]+)/.exec(className || '');
  const lang = langMatch?.[1] || 'code';
  const rawCode = extractTextFromChildren(children).replace(/\n$/, '');

  const handleCopyCode = () => {
    navigator.clipboard.writeText(rawCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 rounded-xl border border-neutral-800 bg-[#0d1117] text-neutral-100 overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#161616] border-b border-neutral-800 text-[10px] font-mono">
        <span className="text-neutral-200 uppercase font-semibold tracking-wider">{lang}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="flex items-center gap-1 text-neutral-300 hover:text-white transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed m-0">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export default function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="prose prose-sm max-w-none text-inherit prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-[#111111] prose-p:leading-relaxed prose-p:my-2 prose-li:my-0.5 prose-strong:font-bold">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={{
          pre({ children }) {
            return <>{children}</>;
          },
          code({ className, children, ...props }) {
            const isBlock = Boolean(className) || extractTextFromChildren(children).includes('\n');
            if (isBlock) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            return (
              <code
                className="px-1 py-0.5 bg-neutral-200/70 text-[#111111] font-mono text-[11px] border border-neutral-300"
                {...props}
              >
                {children}
              </code>
            );
          },
          table({ children }) {
            return (
              <div className="my-3 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <table className="scientific-table text-xs">{children}</table>
              </div>
            );
          },
          a({ href, children }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[#0A0A0A] underline decoration-neutral-400 hover:decoration-[#0A0A0A] font-medium break-all"
              >
                <span>{children}</span>
                <ExternalLink className="w-3 h-3 inline shrink-0" />
              </a>
            );
          },
          blockquote({ children }) {
            return (
              <blockquote className="border-l-4 border-[#0A0A0A] bg-neutral-50 pl-3.5 py-2 my-2 rounded-r-lg text-neutral-800 italic">
                {children}
              </blockquote>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
