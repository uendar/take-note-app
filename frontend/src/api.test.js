import { api, ApiError, setApiUser } from './api.js';

function mockFetch(status, body) {
  const res = {
    ok: status >= 200 && status < 300,
    status,
    json: body === undefined ? () => Promise.reject(new Error('not json')) : () => Promise.resolve(body),
  };
  globalThis.fetch = vi.fn().mockResolvedValue(res);
}

afterEach(() => setApiUser(null));

describe('api client', () => {
  it('sends the chosen user in X-User-Id', async () => {
    mockFetch(200, { success: true, notes: [] });
    setApiUser(3);

    await api.myNotes();

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/api/notes');
    expect(init.headers['X-User-Id']).toBe('3');
  });

  it('reads the user list from the success envelope', async () => {
    mockFetch(200, { success: true, users: [{ id: 1, name: 'Arta Krasniqi' }] });

    const users = await api.users();

    expect(fetch.mock.calls[0][0]).toBe('/api/users');
    expect(users).toEqual([{ id: 1, name: 'Arta Krasniqi' }]);
  });

  it('sends a JSON body on PATCH', async () => {
    mockFetch(200, { success: true, note: { id: 1 } });
    setApiUser(1);

    await api.saveNote(1, { title: 'Ri' });

    const [, init] = fetch.mock.calls[0];
    expect(init.method).toBe('PATCH');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"title":"Ri"}');
  });

  it('throws the message and field errors the API sent', async () => {
    mockFetch(400, { success: false, message: 'Titulli nuk mund të jetë bosh.', errors: { title: 'Titulli nuk mund të jetë bosh.' } });

    const err = await api.saveNote(1, { title: '' }).catch((e) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toBe('Titulli nuk mund të jetë bosh.');
    expect(err.errors.title).toBe('Titulli nuk mund të jetë bosh.');
  });

  it('gives a general message when the answer is not JSON', async () => {
    mockFetch(502, undefined);

    const err = await api.myNotes().catch((e) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toMatch(/gabim/i);
  });

  it('gives a message when the server cannot be reached', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    const err = await api.myNotes().catch((e) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toMatch(/serverin/);
    expect(err.message).not.toMatch(/Failed to fetch/);
  });
});
