const TONES = {
  available: 'available',
  rented: 'active',
  maintenance: 'maintenance',
  pending: 'pending',
  confirmed: 'active',
  active: 'active',
  completed: 'success',
  cancelled: 'danger',
  paid: 'success',
  failed: 'danger',
  refunded: 'neutral',
  admin: 'active',
  customer: 'neutral',
};

export default function StatusBadge({ status }) {
  const tone = TONES[status] || 'neutral';
  return (
    <span className={`status-badge status-badge--${tone} capitalize`}>
      {status ? status.replace(/_/g, ' ') : 'none'}
    </span>
  );
}
