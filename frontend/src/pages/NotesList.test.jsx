import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '../api.js';
import { renderPage } from '../test/utils.jsx';
import NotesList from './NotesList.jsx';

vi.mock('../api.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, api: { users: vi.fn(), counts: vi.fn(), myNotes: vi.fn(), sharedNotes: vi.fn() } };
});

const notes = [
  { id: 1, title: 'Përgatitja e demonstrimit', meeting_at: '2026-11-03T08:30:00Z', duration_sec: 1500, excerpt: 'a', shared_with_count: 0 },
  { id: 2, title: 'Buxheti i marketingut', meeting_at: '2026-11-02T08:30:00Z', duration_sec: 900, excerpt: 'b', shared_with_count: 2 },
];

beforeEach(() => {
  vi.resetAllMocks();
  api.users.mockResolvedValue([{ id: 1, name: 'Arta', email: 'a@x.al' }]);
  api.counts.mockResolvedValue({ own: 2, shared: 0, trash: 0 });
  api.myNotes.mockResolvedValue(notes);
});

describe('NotesList search', () => {
  it('finds a title with special letters when typing without them', async () => {
    const user = userEvent.setup();
    renderPage(<NotesList kind="own" />);
    await screen.findByText('Buxheti i marketingut');

    await user.type(screen.getByRole('searchbox', { name: 'Kërko sipas titullit' }), 'pergatitja');

    expect(screen.getByText('Përgatitja e demonstrimit')).toBeInTheDocument();
    expect(screen.queryByText('Buxheti i marketingut')).not.toBeInTheDocument();
  });

  it('says so when nothing matches', async () => {
    const user = userEvent.setup();
    renderPage(<NotesList kind="own" />);
    await screen.findByText('Buxheti i marketingut');

    await user.type(screen.getByRole('searchbox'), 'asgjë');

    expect(screen.getByText('Asnjë rezultat')).toBeInTheDocument();
  });

  it('shows how many people a note is shared with', async () => {
    renderPage(<NotesList kind="own" />);

    expect(await screen.findByText('E ndarë me 2')).toBeInTheDocument();
  });
});
