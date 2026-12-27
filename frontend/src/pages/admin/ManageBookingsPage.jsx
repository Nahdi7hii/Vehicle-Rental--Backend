import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { bookingApi } from '../../api/services';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import { capitalize, formatCurrency, formatDate, getErrorMessage } from '../../utils/format';

// Mirrors the backend workflow: pending -> confirmed -> active -> completed
const NEXT_ACTIONS = {
  pending: [{ status: 'confirmed', label: 'Confirm', cls: 'btn-primary' }, { status: 'cancelled', label: 'Cancel', cls: 'btn-danger' }],
  confirmed: [{ status: 'active', label: 'Start rental', cls: 'btn-primary' }, { status: 'cancelled', label: 'Cancel', cls: 'btn-danger' }],
  active: [{ status: 'completed', label: 'Complete', cls: 'btn-primary' }],
  completed: [],
  cancelled: [],
};

export default function ManageBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    bookingApi
      .list({ page, limit: 15, status: status || undefined })
      .then((res) => { setBookings(res.data); setPagination(res.pagination); })
      .catch((error) => {
        const message = getErrorMessage(error);
        setBookings([]);
        setPagination(null);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, [page, status]);

  useEffect(load, [load]);

  const changeStatus = async (booking, nextStatus) => {
    if (nextStatus === 'cancelled' && !window.confirm('Cancel this booking?')) return;
    setBusyId(booking._id);
    try {
      const res = await bookingApi.updateStatus(booking._id, nextStatus);
      toast.success(res.message);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Booking management"
        action={(
          <select className="input w-44" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            <option value="">All statuses</option>
            {Object.keys(NEXT_ACTIONS).map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        )}
      />
      {loading ? <Spinner /> : loadError ? <LoadError message={loadError} onRetry={load} /> : bookings.length === 0 ? <EmptyState title="No bookings found" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Customer</th><th className="table-th">Vehicle</th><th className="table-th">Dates</th>
                <th className="table-th">Total</th><th className="table-th">Status</th><th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="table-td"><p className="font-medium">{b.user?.name || 'Deleted user'}</p><p className="text-xs text-slate-500">{b.user?.email}</p></td>
                  <td className="table-td"><p>{b.vehicle?.name || 'Vehicle removed'}</p><p className="font-mono text-xs text-slate-500">{b.vehicle?.registrationNumber}</p></td>
                  <td className="table-td text-xs">{formatDate(b.startDate)} &rarr; {formatDate(b.endDate)}<br />{b.totalDays} day(s) &middot; {b.pickupLocation}</td>
                  <td className="table-td">{formatCurrency(b.totalPrice)}</td>
                  <td className="table-td"><StatusBadge status={b.status} /></td>
                  <td className="table-td whitespace-nowrap">
                    {NEXT_ACTIONS[b.status].length === 0 && <span className="text-xs text-slate-400">No actions</span>}
                    {NEXT_ACTIONS[b.status].map((a) => (
                      <button key={a.status} type="button" className={`${a.cls} btn-sm mr-2`} disabled={busyId === b._id} onClick={() => changeStatus(b, a.status)}>
                        {a.label}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
