import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// react-markdown doesn't render raw HTML (a <script> in a note stays plain
// text) and it drops javascript: links, so we don't need a sanitizer here.
export default function Markdown({ children }) {
  return (
    <div className="markdown text-sm text-slate-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
