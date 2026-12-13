import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useToast } from '../Toast.jsx';
import { useUser } from '../UserContext.jsx';
import { formatDate } from '../format.js';
import PageHeader from '../components/PageHeader.jsx';
import { Empty, ErrorState, Loading } from '../components/States.jsx';

const BULK = 'bulk';

export default function TrashPage() {
  const { data: notes, error, loading, reload, setData } = useAsync(api.trash);
  const { refreshCounts } = useUser();
  const toast = useToast();

  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null); // BULK, or the id of one note
  const [selected, setSelected] = useState([]);

  // the confirm state goes away by itself if nobody clicks again
  useEffect(() => {
    if (confirmId === null) return;
    const timer = setTimeout(() => setConfirmId(null), 5000);
    return () => clearTimeout(timer);
  }, [confirmId]);

  const busy = busyId !== null;

  function toggle(id) {
    setConfirmId(null);
    setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  function toggleAll() {
    setConfirmId(null);
    setSelected(selected.length === notes.length ? [] : notes.map((n) => n.id));
  }

  async function run(note, action, doneMessage, failTitle) {
    setBusyId(note.id);
    try {
      await action(note.id);
      setData(notes.filter((n) => n.id !== note.id));
      setSelected((list) => list.filter((id) => id !== note.id));
      toast.success(doneMessage);
    } catch (err) {
      toast.error(err.message, failTitle);
      reload(); // the list may be out of date
    } finally {
      setBusyId(null);
      setConfirmId(null);
      refreshCounts();
    }
  }

  // Same endpoints as the single actions, one request per selected note.
  async function runMany(action, doneMessage, failTitle) {
    const ids = selected;
    setBusyId(BULK);
    const results = await Promise.allSettled(ids.map((id) => action(id)));

    const done = ids.filter((_, i) => results[i].status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');

    setData(notes.filter((n) => !done.includes(n.id)));
    setSelected(ids.filter((id) => !done.includes(id)));

    if (failed.length === 0) {
      toast.success(doneMessage(done.length));
    } else {
      toast.error(failed[0].reason.message, `${failTitle} (${failed.length} nga ${ids.length})`);
      reload();
    }
    setBusyId(null);
    setConfirmId(null);
    refreshCounts();
  }

  const restore = (note) => run(note, api.restoreNote, 'Shënimi u rikthye.', 'Shënimi nuk u rikthye');
  const remove = (note) => {
    if (confirmId !== note.id) return setConfirmId(note.id);
    run(note, api.deleteForever, 'Shënimi u fshi përgjithmonë.', 'Shënimi nuk u fshi');
  };

  const restoreMany = () =>
    runMany(
      api.restoreNote,
      (n) => (n === 1 ? '1 shënim u rikthye.' : `${n} shënime u rikthyen.`),
      'Disa shënime nuk u rikthyen',
    );
  const removeMany = () => {
    if (confirmId !== BULK) return setConfirmId(BULK);
    runMany(
      api.deleteForever,
      (n) => (n === 1 ? '1 shënim u fshi përgjithmonë.' : `${n} shënime u fshinë përgjithmonë.`),
      'Disa shënime nuk u fshinë',
    );
  };

  let content;
  if (loading) content = <Loading />;
  else if (error) content = <ErrorState error={error} onRetry={reload} />;
  else if (notes.length === 0)
    content = <Empty title="Koshi është bosh" text="Shënimet që hidhni në kosh shfaqen këtu." />;
  else
    content = (
      <>
        <div
          className={`flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-2 text-sm sm:px-6 ${
            confirmId === BULK ? 'bg-red-50/50' : ''
          }`}
        >
          <label className="mr-auto flex items-center gap-3 text-slate-600">
            <input
              type="checkbox"
              checked={selected.length === notes.length}
              onChange={toggleAll}
              disabled={busy}
            />
            {selected.length > 0 ? `${selected.length} të zgjedhura` : 'Zgjidh të gjitha'}
          </label>

          {selected.length > 0 && (
            <>
              <button
                onClick={restoreMany}
                disabled={busy}
                className="rounded-md border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-50"
              >
                Rikthe të zgjedhurat
              </button>
              <button
                onClick={removeMany}
                disabled={busy}
                className={
                  confirmId === BULK
                    ? 'rounded-md bg-red-600 px-3 py-1 font-medium text-white hover:bg-red-700 disabled:opacity-50'
                    : 'rounded-md px-3 py-1 text-red-600 hover:bg-red-50 disabled:opacity-50'
                }
              >
                {confirmId === BULK ? 'Konfirmo fshirjen' : 'Fshi të zgjedhurat'}
              </button>
            </>
          )}
        </div>

        <ul className="divide-y divide-slate-100 text-sm">
          {notes.map((note) => {
            const confirming = confirmId === note.id;
            return (
              <li
                key={note.id}
                className={`flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6 ${
                  confirming ? 'bg-red-50/50' : ''
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(note.id)}
                  onChange={() => toggle(note.id)}
                  disabled={busy}
                  aria-label={`Zgjidh "${note.title}"`}
                />
                <div className="mr-auto min-w-0">
                  <p className="font-medium">{note.title}</p>
                  <p className="text-xs text-slate-500">
                    Hedhur në kosh më {formatDate(note.trashed_at)}
                  </p>
                </div>
                <button
                  onClick={() => restore(note)}
                  disabled={busy}
                  className="rounded-md border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-50"
                >
                  Rikthe
                </button>
                <button
                  onClick={() => remove(note)}
                  disabled={busy}
                  className={
                    confirming
                      ? 'rounded-md bg-red-600 px-3 py-1 font-medium text-white hover:bg-red-700 disabled:opacity-50'
                      : 'rounded-md px-3 py-1 text-red-600 hover:bg-red-50 disabled:opacity-50'
                  }
                >
                  {confirming ? 'Konfirmo fshirjen' : 'Fshi përgjithmonë'}
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );

  return (
    <>
      <PageHeader title="Koshi" />
      <p className="px-4 pt-4 pb-2 text-sm text-slate-500 sm:px-6">
        Shënimet në kosh nuk shihen nga askush, as nga ata me të cilët i keni ndarë.
      </p>
      {content}
    </>
  );
}
