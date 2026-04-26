import { Database, Zap } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function Header({ theme, onToggleTheme, onToggleSidebar, isConnected }) {
  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button className="sidebar-toggle" onClick={onToggleSidebar} aria-label="Toggle sidebar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div className="header-brand">
          <div className="header-logo">
            <Database />
          </div>
          <div>
            <div className="header-title">SQL Agent</div>
            <div className="header-subtitle">AI-Powered Database Query Engine</div>
          </div>
        </div>
      </div>

      <div className="header-actions">
        <div className="header-status">
          <span className="header-status-dot" />
          {isConnected ? 'Connected' : 'Offline'}
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
