import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, ApiError } from '../api.js';
import { renderPage } from '../test/utils.jsx';
import TrashPage from './TrashPage.jsx';

vi.mock('../api.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    api: {
      users: vi.fn(),
      counts: vi.fn(),
      trash: vi.fn(),
      restoreNote: vi.fn(),
      deleteForever: vi.fn(),
    },
  };
});

const trashed = () => [
  { id: 5, title: 'Retrospektiva', trashed_at: '2026-10-28T12:00:00Z' },
  { id: 31, title: 'Buxheti', trashed_at: '2026-10-16T12:00:00Z' },
  { id: 40, title: 'Telefonata', trashed_at: '2026-09-16T12:00:00Z' },
];

beforeEach(() => {
  vi.resetAllMocks();
  api.users.mockResolvedValue([{ id: 2, name: 'Besnik Hoxha', email: 'b@x.al' }]);
  api.counts.mockResolvedValue({ own: 1, shared: 0, trash: 3 });
  api.trash.mockResolvedValue(trashed());
  api.restoreNote.mockResolvedValue({ success: true });
  api.deleteForever.mockResolvedValue({ success: true });
});

const row = (title) => screen.getByText(title).closest('li');

describe('TrashPage', () => {
  it('lists the trashed notes', async () => {
    renderPage(<TrashPage />);

    expect(await screen.findByText('Retrospektiva')).toBeInTheDocument();
    expect(screen.getByText('Buxheti')).toBeInTheDocument();
    expect(screen.getByText('Telefonata')).toBeInTheDocument();
  });

  it('shows an empty state when the trash is empty', async () => {
    api.trash.mockResolvedValue([]);
    renderPage(<TrashPage />);

    expect(await screen.findByText('Koshi është bosh')).toBeInTheDocument();
  });

  it('shows the API error when the list cannot be loaded', async () => {
    api.trash.mockRejectedValue(new ApiError('Ndodhi një gabim i papritur.', 500));
    renderPage(<TrashPage />);

    expect(await screen.findByText('Ndodhi një gabim i papritur.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Provo përsëri' })).toBeInTheDocument();
  });

  it('needs a second click to delete a note for good', async () => {
    const user = userEvent.setup();
    renderPage(<TrashPage />);
    await screen.findByText('Buxheti');

    await user.click(within(row('Buxheti')).getByRole('button', { name: 'Fshi përgjithmonë' }));

    expect(api.deleteForever).not.toHaveBeenCalled();
    const confirm = within(row('Buxheti')).getByRole('button', { name: 'Konfirmo fshirjen' });

    await user.click(confirm);

    await waitFor(() => expect(api.deleteForever).toHaveBeenCalledWith(31));
    await waitFor(() => expect(screen.queryByText('Buxheti')).not.toBeInTheDocument());
  });

  it('restores a note and removes it from the list', async () => {
    const user = userEvent.setup();
    renderPage(<TrashPage />);
    await screen.findByText('Retrospektiva');

    await user.click(within(row('Retrospektiva')).getByRole('button', { name: 'Rikthe' }));

    await waitFor(() => expect(api.restoreNote).toHaveBeenCalledWith(5));
    await waitFor(() => expect(screen.queryByText('Retrospektiva')).not.toBeInTheDocument());
    expect(await screen.findByText('Shënimi u rikthye.')).toBeInTheDocument();
  });

  it('shows the API message when a restore fails', async () => {
    api.restoreNote.mockRejectedValue(new ApiError('Shënimi nuk u gjet në koshin tuaj.', 404));
    const user = userEvent.setup();
    renderPage(<TrashPage />);
    await screen.findByText('Retrospektiva');

    await user.click(within(row('Retrospektiva')).getByRole('button', { name: 'Rikthe' }));

    expect(await screen.findByText('Shënimi nuk u gjet në koshin tuaj.')).toBeInTheDocument();
  });

  it('restores several selected notes together', async () => {
    const user = userEvent.setup();
    renderPage(<TrashPage />);
    await screen.findByText('Retrospektiva');

    await user.click(screen.getByRole('checkbox', { name: 'Zgjidh "Retrospektiva"' }));
    await user.click(screen.getByRole('checkbox', { name: 'Zgjidh "Telefonata"' }));
    expect(screen.getByText('2 të zgjedhura')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Rikthe të zgjedhurat' }));

    await waitFor(() => expect(api.restoreNote).toHaveBeenCalledTimes(2));
    expect(api.restoreNote).toHaveBeenCalledWith(5);
    expect(api.restoreNote).toHaveBeenCalledWith(40);
    await waitFor(() => expect(screen.queryByText('Telefonata')).not.toBeInTheDocument());
    expect(screen.getByText('Buxheti')).toBeInTheDocument();
  });

  it('needs a second click to delete the selected notes for good', async () => {
    const user = userEvent.setup();
    renderPage(<TrashPage />);
    await screen.findByText('Retrospektiva');

    await user.click(screen.getByRole('checkbox', { name: /Zgjidh të gjitha/ }));
    await user.click(screen.getByRole('button', { name: 'Fshi të zgjedhurat' }));
    expect(api.deleteForever).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Konfirmo fshirjen' }));

    await waitFor(() => expect(api.deleteForever).toHaveBeenCalledTimes(3));
    expect(await screen.findByText('Koshi është bosh')).toBeInTheDocument();
  });

  it('keeps the notes that failed selected and shows the error', async () => {
    api.restoreNote.mockImplementation((id) =>
      id === 31 ? Promise.reject(new ApiError('Shënimi nuk u gjet në koshin tuaj.', 404)) : Promise.resolve({}),
    );
    const user = userEvent.setup();
    renderPage(<TrashPage />);
    await screen.findByText('Retrospektiva');

    await user.click(screen.getByRole('checkbox', { name: /Zgjidh të gjitha/ }));
    await user.click(screen.getByRole('button', { name: 'Rikthe të zgjedhurat' }));

    expect(await screen.findByText('Disa shënime nuk u rikthyen (1 nga 3)')).toBeInTheDocument();
    expect(screen.getByText('Shënimi nuk u gjet në koshin tuaj.')).toBeInTheDocument();
  });
});
