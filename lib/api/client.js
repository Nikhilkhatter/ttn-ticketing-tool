function buildQuery(params) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export function getTickets(apiFetch, { page = 1, limit = 20, sort = 'desc', status, search } = {}) {
  return apiFetch(`/tickets${buildQuery({ page, limit, sort, status, search })}`);
}

export function getTicket(apiFetch, id) {
  return apiFetch(`/tickets/${id}`);
}

export function createTicket(apiFetch, body) {
  return apiFetch('/tickets', { method: 'POST', body });
}

export function patchTicket(apiFetch, id, body) {
  return apiFetch(`/tickets/${id}`, { method: 'PATCH', body });
}

export function deleteTicket(apiFetch, id) {
  return apiFetch(`/tickets/${id}`, { method: 'DELETE' });
}

export function addComment(apiFetch, ticketId, message) {
  return apiFetch(`/tickets/${ticketId}/comments`, { method: 'POST', body: { message } });
}

export function deleteComment(apiFetch, ticketId, commentId) {
  return apiFetch(`/tickets/${ticketId}/comments/${commentId}`, { method: 'DELETE' });
}

export function getAssignees(apiFetch, { page = 1, limit = 100 } = {}) {
  return apiFetch(`/users/assignees${buildQuery({ page, limit })}`);
}

export function getUsers(apiFetch, { page = 1, limit = 20 } = {}) {
  return apiFetch(`/users${buildQuery({ page, limit })}`);
}

export function getRoles(apiFetch) {
  return apiFetch('/roles');
}

export function patchUserRole(apiFetch, userId, roleId) {
  return apiFetch(`/users/${userId}`, { method: 'PATCH', body: { roleId } });
}
