const COLORS = {
  available: 'status-available',
  rented: 'status-pending',
  maintenance: 'status-neutral',
  pending: 'status-pending',
  confirmed: 'status-active',
  active: 'status-active',
  completed: 'status-available',
  cancelled: 'status-unavailable',
  paid: 'status-available',
  failed: 'status-unavailable',
  refunded: 'status-neutral',
  admin: 'status-active',
  customer: 'status-neutral',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge ${COLORS[status] || 'status-neutral'}`}>
      {status ? status.replace(/_/g, ' ') : 'none'}
    </span>
  );
}
