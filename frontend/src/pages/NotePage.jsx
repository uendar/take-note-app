import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useToast } from '../Toast.jsx';
import { useUser } from '../UserContext.jsx';
import { formatDate, formatDuration, formatTime, timeAgo } from '../format.js';
import Markdown from '../components/Markdown.jsx';
import { ErrorState, Loading } from '../components/States.jsx';

const inputClass =
  'w-full rounded-lg border px-3 py-2 focus:ring-2 focus:outline-none';

export default function NotePage() {
  const { id } = useParams();
  const { data: note, error, loading, reload, setData } = useAsync(() => api.note(id), [id]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <>
        <div className="border-b border-slate-200 px-4 py-4 sm:px-6">
          <BackLink to="/" label="Shënimet e mia" />
        </div>
        <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />
      </>
    );
  }
  return note.is_owner ? (
    <OwnNote note={note} onSaved={setData} />
  ) : (
    <SharedNote note={note} />
  );
}

function BackLink({ to, label }) {
  return (
    <Link to={to} className="text-sm text-slate-500 hover:text-slate-800">
      ← {label}
    </Link>
  );
}

function Meta({ note, withUpdated }) {
  return (
    <p className="mt-1 text-xs text-slate-500">
      {formatDate(note.meeting_at)} · {formatTime(note.meeting_at)} · {formatDuration(note.duration_sec)}
      {withUpdated && ` · Ndryshuar ${timeAgo(note.updated_at)}`}
    </p>
  );
}

function SharedNote({ note }) {
  return (
    <div>
      <div className="border-b border-slate-200 px-4 py-4 sm:px-6">
        <BackLink to="/shared" label="Të ndara me mua" />
      </div>
      <div className="space-y-4 px-4 py-5 sm:px-6">
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
          Ndarë nga <strong>{note.owner_name}</strong> · Vetëm për lexim
        </p>
        <div>
          <h1 className="text-lg font-semibold">{note.title}</h1>
          <Meta note={note} />
        </div>
        <Markdown>{note.body}</Markdown>
      </div>
    </div>
  );
}

function OwnNote({ note, onSaved }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { refreshCounts } = useUser();

  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [tab, setTab] = useState('write');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const dirty = title !== note.title || body !== note.body;

  // the browser asks before the tab is closed or refreshed with unsaved edits
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    setBusy(true);
    setFieldErrors({});
    try {
      const saved = await api.saveNote(note.id, { title, body });
      onSaved(saved);
      setTitle(saved.title);
      toast.success('Shënimi u ruajt.');
    } catch (err) {
      setFieldErrors(err.errors);
      toast.error(err.message, 'Shënimi nuk u ruajt');
    } finally {
      setBusy(false);
    }
  }

  async function moveToTrash() {
    setBusy(true);
    try {
      await api.trashNote(note.id);
      toast.success('Shënimi u hodh në kosh.');
      refreshCounts();
      navigate('/');
    } catch (err) {
      toast.error(err.message, 'Shënimi nuk u hodh në kosh');
      setBusy(false);
    }
  }

  const tabClass = (name) =>
    `px-3 py-1.5 text-sm ${
      tab === name
        ? 'border-b-2 border-brand-600 font-medium text-brand-700'
        : 'text-slate-500 hover:text-slate-800'
    }`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-4 sm:px-6">
        <span className="mr-auto">
          <BackLink to="/" label="Shënimet e mia" />
        </span>
        {dirty && <span className="text-xs text-amber-700">Ndryshime të paruajtura</span>}
        <button
          onClick={moveToTrash}
          disabled={busy}
          className="rounded-lg px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          Hidhe në kosh
        </button>
        <button
          onClick={save}
          disabled={busy}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Duke ruajtur…' : 'Ruaj'}
        </button>
      </div>

      <div className="space-y-4 px-4 py-5 sm:px-6">
        <div>
          <label htmlFor="title" className="sr-only">
            Titulli
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            className={`${inputClass} text-lg font-semibold ${
              fieldErrors.title
                ? 'border-red-400 focus:ring-red-100'
                : 'border-slate-200 focus:border-brand-500 focus:ring-brand-100'
            }`}
          />
          {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
          <Meta note={note} withUpdated />
        </div>

        <div>
          <div className="mb-2 flex border-b border-slate-200" role="tablist">
            <button role="tab" aria-selected={tab === 'write'} onClick={() => setTab('write')} className={tabClass('write')}>
              Shkruaj
            </button>
            <button role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')} className={tabClass('preview')}>
              Parapamje
            </button>
          </div>

          {tab === 'write' ? (
            <>
              <label htmlFor="body" className="sr-only">
                Teksti
              </label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                aria-invalid={Boolean(fieldErrors.body)}
                className={`${inputClass} h-72 resize-y font-mono text-sm ${
                  fieldErrors.body
                    ? 'border-red-400 focus:ring-red-100'
                    : 'border-slate-200 focus:border-brand-500 focus:ring-brand-100'
                }`}
              />
              {fieldErrors.body && <p className="mt-1 text-xs text-red-600">{fieldErrors.body}</p>}
            </>
          ) : body.trim() ? (
            <Markdown>{body}</Markdown>
          ) : (
            <p className="text-sm text-slate-500">Nuk ka tekst për të shfaqur.</p>
          )}
        </div>
      </div>
    </div>
  );
}
