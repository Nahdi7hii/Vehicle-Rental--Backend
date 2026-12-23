const COLORS = {
  available: 'bg-green-100 text-green-800',
  rented: 'bg-amber-100 text-amber-800',
  maintenance: 'bg-red-100 text-red-800',
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  active: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-slate-200 text-slate-700',
  paid: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  refunded: 'bg-purple-100 text-purple-800',
  admin: 'bg-purple-100 text-purple-800',
  customer: 'bg-slate-100 text-slate-700',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${COLORS[status] || 'bg-slate-100 text-slate-700'}`}>
      {status ? status.replace(/_/g, ' ') : 'none'}
    </span>
  );
}
