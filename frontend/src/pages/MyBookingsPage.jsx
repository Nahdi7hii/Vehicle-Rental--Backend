import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { bookingApi, paymentApi } from '../api/services';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import LoadError from '../components/LoadError';
import { capitalize, formatCurrency, formatDate, getErrorMessage, isoDate } from '../utils/format';

const PAYMENT_METHODS = ['cash', 'card', 'mobile_banking'];

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [payBooking, setPayBooking] = useState(null);
  const [method, setMethod] = useState('card');

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    bookingApi
      .mine(statusFilter ? { status: statusFilter } : undefined)
      .then((res) => setBookings(res.data))
      .catch((error) => {
        const message = getErrorMessage(error);
        setBookings([]);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(load, [load]);

  const canCancel = (b) => ['pending', 'confirmed'].includes(b.status) && b.startDate.slice(0, 10) > isoDate(0);
  const canPay = (b) => b.status !== 'cancelled' && (!b.payment || b.payment.status === 'failed');

  const handleCancel = async (booking) => {
    if (!window.confirm('Cancel this booking?')) return;
    setBusyId(booking._id);
    try {
      await bookingApi.cancel(booking._id, 'Cancelled by customer');
      toast.success('Booking cancelled');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handlePay = async () => {
    setBusyId(payBooking._id);
    try {
      const res = await paymentApi.create({ booking: payBooking._id, paymentMethod: method });
      toast.success(`${res.message}. Transaction ${res.data.transactionId}`);
      setPayBooking(null);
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
        title="My bookings"
        subtitle="Track, pay for and cancel your rentals."
        action={(
          <select className="input w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {['pending', 'confirmed', 'active', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        )}
      />

      {loading ? (
        <Spinner />
      ) : loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet"><Link to="/" className="text-blue-600">Browse vehicles</Link></EmptyState>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-56">
                <p className="font-semibold">{b.vehicle ? `${b.vehicle.name} (${b.vehicle.registrationNumber})` : 'Vehicle removed'}</p>
                <p className="text-sm text-slate-500">
                  {formatDate(b.startDate)} &rarr; {formatDate(b.endDate)} &middot; {b.totalDays} day(s)
                </p>
                <p className="text-xs text-slate-500">{b.pickupLocation} &rarr; {b.returnLocation}</p>
              </div>
              <div className="text-sm">
                <p className="font-semibold">{formatCurrency(b.totalPrice)}</p>
                <p className="text-xs text-slate-500">{formatCurrency(b.pricePerDay)} / day</p>
              </div>
              <div className="flex flex-col items-start gap-1 text-xs">
                <span>Booking: <StatusBadge status={b.status} /></span>
                <span>Payment: <StatusBadge status={b.payment?.status || 'unpaid'} /></span>
              </div>
              <div className="flex gap-2">
                {canPay(b) && (
                  <button type="button" className="btn-primary btn-sm" onClick={() => setPayBooking(b)} disabled={busyId === b._id}>Pay</button>
                )}
                {canCancel(b) && (
                  <button type="button" className="btn-danger btn-sm" onClick={() => handleCancel(b)} disabled={busyId === b._id}>Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(payBooking)} title="Simulated payment" onClose={() => setPayBooking(null)}>
        {payBooking && (
          <div className="space-y-4">
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              This is a simulation for an academic project. No real money is charged. An administrator marks the payment as paid.
            </p>
            <p className="text-sm">Amount: <strong>{formatCurrency(payBooking.totalPrice)}</strong></p>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((m) => (
                <label key={m} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} /> {capitalize(m)}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setPayBooking(null)}>Close</button>
              <button type="button" className="btn-primary" onClick={handlePay} disabled={busyId === payBooking._id}>Submit payment</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
