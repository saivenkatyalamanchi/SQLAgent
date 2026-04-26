/**
 * API client for the SQL Agent backend.
 */

const API_BASE = 'http://localhost:8000';

class APIError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.detail = detail;
  }
}

async function handleResponse(response) {
  if (!response.ok) {
    let detail = '';
    try {
      const data = await response.json();
      detail = data.detail || JSON.stringify(data);
    } catch {
      detail = response.statusText;
    }

    if (response.status === 429) {
      throw new APIError('Rate limit exceeded. Please wait a moment.', 429, detail);
    }
    if (response.status === 500) {
      throw new APIError('Server error. The query could not be processed.', 500, detail);
    }
    throw new APIError(`Request failed (${response.status})`, response.status, detail);
  }
  return response.json();
}

/**
 * Send a natural language query to the backend.
 */
export async function sendQuery(question) {
  const response = await fetch(`${API_BASE}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  return handleResponse(response);
}

/**
 * Fetch the database schema.
 */
export async function fetchSchema() {
  const response = await fetch(`${API_BASE}/schema`);
  return handleResponse(response);
}

/**
 * Fetch query history.
 */
export async function fetchHistory(limit = 50) {
  const response = await fetch(`${API_BASE}/history?limit=${limit}`);
  return handleResponse(response);
}

/**
 * Health check.
 */
export async function checkHealth() {
  const response = await fetch(`${API_BASE}/health`);
  return handleResponse(response);
}

export { APIError };
