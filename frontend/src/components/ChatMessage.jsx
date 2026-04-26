import { User, Layers, AlertCircle, Clock } from 'lucide-react';
import SQLDisplay from './SQLDisplay';
import DataTable from './DataTable';
import { formatDuration } from '../utils/formatters';

export default function ChatMessage({ message }) {
  if (message.type === 'user') {
    return (
      <div className="message">
        <div className="message-avatar user">
          <User size={16} />
        </div>
        <div className="message-body">
          <div className="message-sender">You</div>
          <div className="message-text">{message.question}</div>
        </div>
      </div>
    );
  }

  if (message.type === 'error') {
    return (
      <div className="message">
        <div className="message-avatar ai">
          <Layers size={16} />
        </div>
        <div className="message-body">
          <div className="message-sender">SQL Agent</div>
          <div className="error-message">
            <AlertCircle size={16} />
            <div>
              <div>{message.error}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // AI response
  return (
    <div className="message">
      <div className="message-avatar ai">
        <Layers size={16} />
      </div>
      <div className="message-body">
        <div className="message-sender">SQL Agent</div>

        {message.explanation && (
          <div className="explanation">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>{message.explanation}</span>
          </div>
        )}

        <SQLDisplay sql={message.sql_query} />
        <DataTable data={message.result} rowCount={message.row_count} />

        {message.execution_time_ms && (
          <div className="exec-time">
            <Clock size={12} />
            {formatDuration(message.execution_time_ms)}
            · {message.row_count} row{message.row_count !== 1 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  );
}
