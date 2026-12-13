import { Link } from 'react-router';
import { formatDate, formatDuration } from '../format.js';

export default function NoteCard({ note, shared }) {
  return (
    <Link
      to={`/notes/${note.id}`}
      className="block rounded-lg border border-slate-200 p-4 hover:border-brand-500 hover:shadow-sm"
    >
      <h3 className="font-medium">{note.title}</h3>
      <p className="mt-0.5 text-xs text-slate-500">
        {formatDate(note.meeting_at)} · {formatDuration(note.duration_sec)}
      </p>
      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{note.excerpt}</p>

      {shared ? (
        <span className="mt-3 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
          Ndarë nga {note.owner_name}
        </span>
      ) : (
        note.shared_with_count > 0 && (
          <span className="mt-3 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
            E ndarë me {note.shared_with_count}
          </span>
        )
      )}
    </Link>
  );
}
