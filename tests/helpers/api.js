const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

export function getBaseUrl() {
  return BASE_URL;
}

export function hasIntegrationEnv() {
  return Boolean(process.env.TEST_BASE_URL);
}

export async function api(path, options = {}) {
  const headers = { ...options.headers };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { response, data, status: response.status };
}

export async function login(email, password) {
  const { status, data } = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });

  if (status !== 200 || !data?.accessToken) {
    throw new Error(`Login failed for ${email}: ${data?.error || status}`);
  }

  return data.accessToken;
}

export async function createTicket(token, overrides = {}) {
  const { status, data } = await api('/api/tickets', {
    method: 'POST',
    token,
    body: {
      title: overrides.title || `Test ticket ${Date.now()}`,
      description: overrides.description || 'Integration test ticket',
      ...overrides,
    },
  });

  if (status !== 201 || !data?.id) {
    throw new Error(`Create ticket failed: ${data?.error || status}`);
  }

  return data;
}

export async function patchTicket(token, ticketId, body) {
  return api(`/api/tickets/${ticketId}`, {
    method: 'PATCH',
    token,
    body,
  });
}
