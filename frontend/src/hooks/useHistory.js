import { useState, useCallback, useEffect } from 'react';

/**
 * Hook for managing chat message history (local + optional server sync).
 */
export function useHistory() {
  const [messages, setMessages] = useState([]);

  const addUserMessage = useCallback((question) => {
    const message = {
      id: Date.now(),
      type: 'user',
      question,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, message]);
    return message;
  }, []);

  const addAIMessage = useCallback((response) => {
    const message = {
      id: Date.now() + 1,
      type: 'ai',
      sql_query: response.sql_query,
      result: response.result,
      explanation: response.explanation,
      row_count: response.row_count,
      execution_time_ms: response.execution_time_ms,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, message]);
    return message;
  }, []);

  const addErrorMessage = useCallback((errorText) => {
    const message = {
      id: Date.now() + 1,
      type: 'error',
      error: errorText,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, message]);
    return message;
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return { messages, addUserMessage, addAIMessage, addErrorMessage, clearMessages };
}
