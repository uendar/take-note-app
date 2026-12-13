import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useToast } from '../Toast.jsx';
import { useUser } from '../UserContext.jsx';
import { formatDate } from '../format.js';
import PageHeader from '../components/PageHeader.jsx';
import { Empty, ErrorState, Loading } from '../components/States.jsx';

export default function TrashPage() {
  const { data: notes, error, loading, reload, setData } = useAsync(api.trash);
  const { refreshCounts } = useUser();
  const toast = useToast();

  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  // the confirm state goes away by itself if nobody clicks again
  useEffect(() => {
    if (confirmId === null) return;
    const timer = setTimeout(() => setConfirmId(null), 5000);
    return () => clearTimeout(timer);
  }, [confirmId]);

  async function run(note, action, doneMessage, failTitle) {
    setBusyId(note.id);
    try {
      await action(note.id);
      setData(notes.filter((n) => n.id !== note.id));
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

  const restore = (note) => run(note, api.restoreNote, 'Shënimi u rikthye.', 'Shënimi nuk u rikthye');
  const remove = (note) => {
    if (confirmId !== note.id) return setConfirmId(note.id);
    run(note, api.deleteForever, 'Shënimi u fshi përgjithmonë.', 'Shënimi nuk u fshi');
  };

  let content;
  if (loading) content = <Loading />;
  else if (error) content = <ErrorState error={error} onRetry={reload} />;
  else if (notes.length === 0)
    content = <Empty title="Koshi është bosh" text="Shënimet që hidhni në kosh shfaqen këtu." />;
  else
    content = (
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
              <div className="mr-auto min-w-0">
                <p className="font-medium">{note.title}</p>
                <p className="text-xs text-slate-500">
                  Hedhur në kosh më {formatDate(note.trashed_at)}
                </p>
              </div>
              <button
                onClick={() => restore(note)}
                disabled={busyId === note.id}
                className="rounded-md border border-slate-200 px-3 py-1 hover:bg-slate-50 disabled:opacity-50"
              >
                Rikthe
              </button>
              <button
                onClick={() => remove(note)}
                disabled={busyId === note.id}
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
