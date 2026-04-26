import { useState, useCallback, useEffect } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import { useTheme } from './hooks/useTheme';
import { useQuery } from './hooks/useQuery';
import { useHistory } from './hooks/useHistory';
import { checkHealth } from './utils/api';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { executeQuery, isLoading } = useQuery();
  const { messages, addUserMessage, addAIMessage, addErrorMessage, clearMessages } = useHistory();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Health check on mount
  useEffect(() => {
    checkHealth()
      .then(() => setIsConnected(true))
      .catch(() => setIsConnected(false));

    // Periodic health check
    const interval = setInterval(() => {
      checkHealth()
        .then(() => setIsConnected(true))
        .catch(() => setIsConnected(false));
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleSendMessage = useCallback(async (question) => {
    addUserMessage(question);

    try {
      const response = await executeQuery(question);
      addAIMessage(response);
    } catch (err) {
      addErrorMessage(err.message || 'Something went wrong. Please try again.');
    }
  }, [executeQuery, addUserMessage, addAIMessage, addErrorMessage]);

  const handleSelectHistory = useCallback((question) => {
    handleSendMessage(question);
  }, [handleSendMessage]);

  const handleNewChat = useCallback(() => {
    clearMessages();
  }, [clearMessages]);

  return (
    <div className="app-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onSelectHistory={handleSelectHistory}
        onNewChat={handleNewChat}
      />
      <div className="app-main">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleSidebar={() => setSidebarOpen(prev => !prev)}
          isConnected={isConnected}
        />
        <ChatInterface
          messages={messages}
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
        />
      </div>
    </div>
  );
}
