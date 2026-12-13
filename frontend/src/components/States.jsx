export function Loading() {
  return (
    <div className="space-y-3 p-6" role="status" aria-label="Duke ngarkuar">
      <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
    </div>
  );
}

export function Empty({ title, text }) {
  return (
    <div className="grid h-44 place-items-center px-6 text-center">
      <div>
        <p className="font-medium">{title}</p>
        {text && <p className="mt-1 text-sm text-slate-500">{text}</p>}
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="grid h-44 place-items-center px-6 text-center" role="alert">
      <div>
        <p className="font-medium text-red-600">Nuk u ngarkua</p>
        <p className="mt-1 text-sm text-slate-500">{error?.message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 rounded-md border border-slate-200 px-3 py-1 text-sm hover:bg-slate-50"
          >
            Provo përsëri
          </button>
        )}
      </div>
    </div>
  );
}
