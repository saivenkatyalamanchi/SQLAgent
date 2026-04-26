export default function LoadingStates() {
  return (
    <div className="message" style={{ animation: 'message-in 0.3s var(--ease-out)' }}>
      <div className="message-avatar ai">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      </div>
      <div className="message-body">
        <div className="message-sender">SQL Agent</div>
        <div className="typing-indicator">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
          <div className="skeleton" style={{ height: '14px', width: '70%' }} />
          <div className="skeleton" style={{ height: '14px', width: '45%' }} />
          <div className="skeleton" style={{ height: '80px', width: '100%', borderRadius: '10px' }} />
        </div>
      </div>
    </div>
  );
}
