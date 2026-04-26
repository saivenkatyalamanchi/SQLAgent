import { useState, useEffect, useRef } from 'react';
import { Code, Copy, Check } from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/components/prism-sql';
import { copyToClipboard } from '../utils/formatters';

export default function SQLDisplay({ sql }) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef(null);

  useEffect(() => {
    if (codeRef.current) {
      Prism.highlightElement(codeRef.current);
    }
  }, [sql]);

  const handleCopy = async () => {
    const success = await copyToClipboard(sql);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!sql) return null;

  return (
    <div className="sql-display">
      <div className="sql-display-header">
        <span className="sql-display-label">
          <Code size={14} />
          Generated SQL
        </span>
        <button className="sql-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="sql-display-code">
        <code ref={codeRef} className="language-sql">
          {sql}
        </code>
      </pre>
    </div>
  );
}
