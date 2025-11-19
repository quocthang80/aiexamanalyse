import React, { useEffect, useRef } from 'react';

// Declare global variables loaded from CDNs in index.html
declare const renderMathInElement: any;
declare const marked: any;

interface SolutionDisplayProps {
  content: string;
}

const SolutionDisplay: React.FC<SolutionDisplayProps> = ({ content }) => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current && content) {
      // 1. Parse markdown to HTML using the 'marked' library
      // We are using the default options, which is generally safe.
      // The content comes from a trusted source (Gemini API).
      const rawHtml = typeof marked !== 'undefined' ? marked.parse(content) : content;
      contentRef.current.innerHTML = rawHtml;
      
      // 2. Find and render math formulas within the generated HTML using KaTeX
      if (typeof renderMathInElement !== 'undefined') {
        renderMathInElement(contentRef.current, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true },
          ],
          throwOnError: false,
        });
      }
    }
  }, [content]);

  // The `prose` classes from Tailwind Typography plugin provide nice styling for the rendered HTML
  return <div ref={contentRef} className="prose prose-base dark:prose-invert max-w-none" />;
};

export default SolutionDisplay;