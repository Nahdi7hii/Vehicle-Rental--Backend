export default function EmptyState({ title = 'Nothing here yet', children }) {
  return (
    <div className="card p-10 text-center">
      <p className="font-medium text-slate-700">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-500">{children}</div>}
    </div>
  );
}
