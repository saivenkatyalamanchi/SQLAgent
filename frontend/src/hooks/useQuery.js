import { useState, useCallback, useRef } from 'react';
import { sendQuery } from '../utils/api';

/**
 * Hook for managing query execution with loading/error states.
 */
export function useQuery() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const executeQuery = useCallback(async (question) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await sendQuery(question);
      return result;
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { executeQuery, isLoading, error, clearError };
}
