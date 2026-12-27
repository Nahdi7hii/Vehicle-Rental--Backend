export default function LoadError({ message, onRetry }) {
  return (
    <div className="card p-6 text-center" role="alert">
      <p className="font-semibold text-slate-800">Unable to load data</p>
      {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
      <button type="button" className="btn-secondary mt-4" onClick={onRetry}>Retry</button>
    </div>
  );
}
