import { useState, useEffect } from 'react';
import { Plus, Clock, Database, CheckCircle, XCircle } from 'lucide-react';
import SchemaExplorer from './SchemaExplorer';
import { fetchSchema, fetchHistory } from '../utils/api';
import { truncate, timeAgo } from '../utils/formatters';

export default function Sidebar({ isOpen, onSelectHistory, onNewChat }) {
  const [activeTab, setActiveTab] = useState('history');
  const [schema, setSchema] = useState([]);
  const [history, setHistory] = useState([]);
  const [schemaLoading, setSchemaLoading] = useState(true);

  // Load schema on mount
  useEffect(() => {
    fetchSchema()
      .then(data => {
        setSchema(data.tables || []);
        setSchemaLoading(false);
      })
      .catch(() => setSchemaLoading(false));
  }, []);

  // Refresh history periodically
  useEffect(() => {
    const loadHistory = () => {
      fetchHistory(30)
        .then(data => setHistory(data.queries || []))
        .catch(() => {});
    };

    loadHistory();
    const interval = setInterval(loadHistory, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'visible' : ''}`} onClick={() => {}} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div style={{ padding: 'var(--space-3)' }}>
          <button className="new-chat-btn" onClick={onNewChat}>
            <Plus size={16} />
            New Chat
          </button>
        </div>

        <div className="sidebar-tabs">
          <button
            className={`sidebar-tab ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <Clock size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
            History
            {history.length > 0 && <span className="count-badge">{history.length}</span>}
          </button>
          <button
            className={`sidebar-tab ${activeTab === 'schema' ? 'active' : ''}`}
            onClick={() => setActiveTab('schema')}
          >
            <Database size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
            Schema
            {schema.length > 0 && <span className="count-badge">{schema.length}</span>}
          </button>
        </div>

        <div className="sidebar-content">
          {activeTab === 'history' && (
            <div>
              {history.length === 0 ? (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                  No queries yet. Ask a question to get started!
                </div>
              ) : (
                history.map(item => (
                  <div
                    key={item.id}
                    className="history-item"
                    onClick={() => onSelectHistory(item.question)}
                  >
                    <div className={`history-item-icon ${item.status}`}>
                      {item.status === 'success' ? (
                        <CheckCircle size={14} />
                      ) : (
                        <XCircle size={14} />
                      )}
                    </div>
                    <div className="history-item-text">
                      <div className="history-item-question">
                        {truncate(item.question, 55)}
                      </div>
                      <div className="history-item-meta">
                        <span>{timeAgo(item.timestamp)}</span>
                        {item.status === 'success' && (
                          <>
                            <span>·</span>
                            <span>{item.row_count} rows</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'schema' && (
            <div>
              {schemaLoading ? (
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="skeleton" style={{ height: '32px', width: '100%' }} />
                  ))}
                </div>
              ) : (
                <SchemaExplorer schema={schema} />
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
