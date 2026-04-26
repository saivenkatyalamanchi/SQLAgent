import { useState, useRef, useEffect, useCallback } from 'react';
import { SendHorizontal, Database, Sparkles } from 'lucide-react';
import ChatMessage from './ChatMessage';
import LoadingStates from './LoadingStates';

const SUGGESTIONS = [
  "List the top 10 customers by total spending",
  "Show all albums by artist 'AC/DC'",
  "Which employees handle the most invoices?",
  "What are the most popular music genres?",
];

export default function ChatInterface({ messages, isLoading, onSendMessage }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 160) + 'px';
    }
  }, [input]);

  const handleSubmit = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [input, isLoading, onSendMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSuggestionClick = (suggestion) => {
    onSendMessage(suggestion);
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="chat-container">
      <div className="chat-messages">
        {isEmpty && !isLoading ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">
              <Sparkles />
            </div>
            <h1 className="chat-empty-title">Ask anything about your data</h1>
            <p className="chat-empty-desc">
              I convert natural language into SQL queries, execute them, and present
              the results — all in real time. Try one of these:
            </p>
            <div className="chat-suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  className="chat-suggestion"
                  onClick={() => handleSuggestionClick(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map(msg => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            {isLoading && <LoadingStates />}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-wrapper">
        <div className="chat-input-container">
          <textarea
            ref={textareaRef}
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your database..."
            rows={1}
            disabled={isLoading}
          />
          <button
            className="chat-send-btn"
            onClick={handleSubmit}
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
          >
            <SendHorizontal size={18} />
          </button>
        </div>
        <div className="chat-input-hint">
          Press <kbd>Enter</kbd> to send · <kbd>Shift + Enter</kbd> for new line
        </div>
      </div>
    </div>
  );
}
