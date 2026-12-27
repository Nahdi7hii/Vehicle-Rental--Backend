import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { paymentApi } from '../api/services';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import LoadError from '../components/LoadError';
import { capitalize, formatCurrency, formatDate, formatDateTime, getErrorMessage } from '../utils/format';

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = () => {
    setLoading(true);
    setLoadError('');
    paymentApi
      .mine()
      .then((res) => setPayments(res.data))
      .catch((error) => {
        const message = getErrorMessage(error);
        setPayments([]);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Payment history" subtitle="Simulated payments for your bookings." />
      {loadError ? (
        <LoadError message={loadError} onRetry={load} />
      ) : payments.length === 0 ? (
        <EmptyState title="No payments yet">Submit a payment from the My Bookings page.</EmptyState>
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Transaction</th>
                <th className="table-th">Vehicle</th>
                <th className="table-th">Rental</th>
                <th className="table-th">Method</th>
                <th className="table-th">Amount</th>
                <th className="table-th">Status</th>
                <th className="table-th">Paid at</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="table-td font-mono text-xs">{p.transactionId}</td>
                  <td className="table-td">{p.booking?.vehicle?.name || '-'}</td>
                  <td className="table-td">{p.booking ? `${formatDate(p.booking.startDate)} - ${formatDate(p.booking.endDate)}` : '-'}</td>
                  <td className="table-td">{capitalize(p.paymentMethod)}</td>
                  <td className="table-td font-medium">{formatCurrency(p.amount)}</td>
                  <td className="table-td"><StatusBadge status={p.status} /></td>
                  <td className="table-td">{formatDateTime(p.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
