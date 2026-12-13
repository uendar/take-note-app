import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, ApiError } from '../api.js';
import { renderPage } from '../test/utils.jsx';
import NotePage from './NotePage.jsx';

vi.mock('../api.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    api: {
      users: vi.fn(),
      counts: vi.fn(),
      note: vi.fn(),
      saveNote: vi.fn(),
      trashNote: vi.fn(),
    },
  };
});

const baseNote = {
  id: 3,
  title: 'Rishikimi i dizajnit',
  body: 'Përfundimi **kryesor** është ky.',
  meeting_at: '2026-09-18T06:45:00Z',
  duration_sec: 840,
  updated_at: '2026-09-18T07:09:00Z',
  owner_name: 'Arta Krasniqi',
  shared_with_count: 1,
};

beforeEach(() => {
  vi.resetAllMocks();
  api.users.mockResolvedValue([{ id: 1, name: 'Arta Krasniqi', email: 'a@x.al' }]);
  api.counts.mockResolvedValue({ own: 1, shared: 0, trash: 0 });
});

const open = () => renderPage(<NotePage />, { path: '/notes/3', route: '/notes/:id' });

describe('NotePage', () => {
  it('shows a shared note as read-only with who shared it', async () => {
    api.note.mockResolvedValue({ ...baseNote, is_owner: false });
    open();

    expect(await screen.findByText('Rishikimi i dizajnit')).toBeInTheDocument();
    expect(screen.getByText(/Ndarë nga/)).toHaveTextContent('Arta Krasniqi');
    expect(screen.getByText(/Vetëm për lexim/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ruaj' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hidhe në kosh' })).not.toBeInTheDocument();
    // markdown is rendered
    expect(screen.getByText('kryesor').tagName).toBe('STRONG');
  });

  it('lets the owner edit and shows the preview tab', async () => {
    api.note.mockResolvedValue({ ...baseNote, is_owner: true });
    const user = userEvent.setup();
    open();

    expect(await screen.findByDisplayValue('Rishikimi i dizajnit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ruaj' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Parapamje' }));

    expect(screen.getByText('kryesor').tagName).toBe('STRONG');
    expect(screen.queryByRole('textbox', { name: 'Teksti' })).not.toBeInTheDocument();
  });

  it('saves the title and body and says so', async () => {
    api.note.mockResolvedValue({ ...baseNote, is_owner: true });
    api.saveNote.mockResolvedValue({ ...baseNote, is_owner: true, title: 'Titull i ri' });
    const user = userEvent.setup();
    open();

    const title = await screen.findByLabelText('Titulli');
    await user.clear(title);
    await user.type(title, 'Titull i ri');
    await user.click(screen.getByRole('button', { name: 'Ruaj' }));

    await waitFor(() =>
      expect(api.saveNote).toHaveBeenCalledWith(3, { title: 'Titull i ri', body: baseNote.body }),
    );
    expect(await screen.findByText('Shënimi u ruajt.')).toBeInTheDocument();
  });

  it('shows the field error from the API next to the title and as a toast', async () => {
    api.note.mockResolvedValue({ ...baseNote, is_owner: true });
    api.saveNote.mockRejectedValue(
      new ApiError('Titulli nuk mund të jetë bosh.', 400, { title: 'Titulli nuk mund të jetë bosh.' }),
    );
    const user = userEvent.setup();
    open();

    await user.clear(await screen.findByLabelText('Titulli'));
    await user.click(screen.getByRole('button', { name: 'Ruaj' }));

    // once under the field, once in the toast
    expect(await screen.findAllByText('Titulli nuk mund të jetë bosh.')).toHaveLength(2);
    expect(screen.getByLabelText('Titulli')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Shënimi nuk u ruajt')).toBeInTheDocument();
  });

  it('warns about unsaved changes', async () => {
    api.note.mockResolvedValue({ ...baseNote, is_owner: true });
    const user = userEvent.setup();
    open();

    const title = await screen.findByLabelText('Titulli');
    expect(screen.queryByText('Ndryshime të paruajtura')).not.toBeInTheDocument();

    await user.type(title, '!');

    expect(screen.getByText('Ndryshime të paruajtura')).toBeInTheDocument();
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('shows the API message when the note is not found', async () => {
    api.note.mockRejectedValue(new ApiError('Shënimi nuk u gjet.', 404));
    open();

    expect(await screen.findByText('Shënimi nuk u gjet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Provo përsëri' })).not.toBeInTheDocument();
  });
});
