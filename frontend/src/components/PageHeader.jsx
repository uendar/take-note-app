export default function PageHeader({ title, children }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
      <h1 className="mr-auto text-lg font-semibold">{title}</h1>
      {children}
    </div>
  );
}
