import { useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks/useAsync.js';
import PageHeader from '../components/PageHeader.jsx';
import NoteCard from '../components/NoteCard.jsx';
import { Empty, ErrorState, Loading } from '../components/States.jsx';

// One page for both "Shënimet e mia" and "Të ndara me mua"
const KINDS = {
  own: {
    title: 'Shënimet e mia',
    load: api.myNotes,
    emptyTitle: 'Nuk keni shënime ende',
    emptyText: 'Shënimet nga takimet tuaja shfaqen këtu.',
  },
  shared: {
    title: 'Të ndara me mua',
    load: api.sharedNotes,
    emptyTitle: 'Asnjë shënim i ndarë me ju',
    emptyText: 'Shënimet që të tjerët ndajnë me ju shfaqen këtu.',
  },
};

export default function NotesList({ kind }) {
  const { title, load, emptyTitle, emptyText } = KINDS[kind];
  const { data: notes, error, loading, reload } = useAsync(load, [kind]);
  const [search, setSearch] = useState('');

  const term = search.trim().toLowerCase();
  const visible = notes?.filter((n) => n.title.toLowerCase().includes(term));

  let content;
  if (loading) content = <Loading />;
  else if (error) content = <ErrorState error={error} onRetry={reload} />;
  else if (notes.length === 0) content = <Empty title={emptyTitle} text={emptyText} />;
  else if (visible.length === 0)
    content = <Empty title="Asnjë rezultat" text={`Asnjë shënim nuk e ka "${search.trim()}" në titull.`} />;
  else
    content = (
      <div className="grid auto-rows-min gap-3 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
        {visible.map((note) => (
          <NoteCard key={note.id} note={note} shared={kind === 'shared'} />
        ))}
      </div>
    );

  return (
    <>
      <PageHeader title={title}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Kërko sipas titullit…"
          aria-label="Kërko sipas titullit"
          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none sm:w-64"
        />
      </PageHeader>
      {content}
    </>
  );
}
