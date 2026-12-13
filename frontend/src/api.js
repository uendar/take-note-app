// Small fetch wrapper. Every request carries the chosen user in X-User-Id,
// and every failure becomes an ApiError whose message is safe to show.

let currentUserId = null;

export function setApiUser(id) {
  currentUserId = id;
}

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (currentUserId) headers['X-User-Id'] = String(currentUserId);
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Nuk u lidh me serverin. Kontrolloni lidhjen dhe provoni përsëri.', 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // not JSON, handled below
  }

  if (!res.ok || !data || data.success === false) {
    const message = data?.message || 'Ndodhi një gabim i papritur. Provoni përsëri.';
    throw new ApiError(message, res.status, data?.errors);
  }
  return data;
}

export const api = {
  users: async () => {
    const res = await fetch('/api/users');
    if (!res.ok) throw new ApiError('Përdoruesit nuk u ngarkuan.', res.status);
    return res.json();
  },
  counts: () => request('/counts').then((d) => d.counts),
  myNotes: () => request('/notes').then((d) => d.notes),
  sharedNotes: () => request('/notes/shared').then((d) => d.notes),
  note: (id) => request(`/notes/${id}`).then((d) => d.note),
  saveNote: (id, changes) =>
    request(`/notes/${id}`, { method: 'PATCH', body: changes }).then((d) => d.note),
  trashNote: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
  trash: () => request('/trash').then((d) => d.notes),
  restoreNote: (id) => request(`/trash/${id}/restore`, { method: 'POST' }),
  deleteForever: (id) => request(`/trash/${id}`, { method: 'DELETE' }),
};
