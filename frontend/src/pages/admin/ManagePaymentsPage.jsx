import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { paymentApi } from '../../api/services';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import { capitalize, formatCurrency, formatDateTime, getErrorMessage } from '../../utils/format';

const NEXT_ACTIONS = {
  pending: [{ status: 'paid', label: 'Mark paid', cls: 'btn-primary' }, { status: 'failed', label: 'Mark failed', cls: 'btn-danger' }],
  paid: [{ status: 'refunded', label: 'Refund', cls: 'btn-secondary' }],
  failed: [],
  refunded: [],
};

export default function ManagePaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    paymentApi
      .list({ page, limit: 15, status: status || undefined })
      .then((res) => { setPayments(res.data); setPagination(res.pagination); })
      .catch((error) => {
        const message = getErrorMessage(error);
        setPayments([]);
        setPagination(null);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, [page, status]);

  useEffect(load, [load]);

  const changeStatus = async (payment, nextStatus) => {
    setBusyId(payment._id);
    try {
      const res = await paymentApi.updateStatus(payment._id, nextStatus);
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
        title="Payment management"
        subtitle="Simulated payments - no real money is processed."
        action={(
          <select className="input w-44" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
            <option value="">All statuses</option>
            {Object.keys(NEXT_ACTIONS).map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        )}
      />
      {loading ? <Spinner /> : loadError ? <LoadError message={loadError} onRetry={load} /> : payments.length === 0 ? <EmptyState title="No payments found" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Transaction</th><th className="table-th">Customer</th><th className="table-th">Vehicle</th>
                <th className="table-th">Method</th><th className="table-th">Amount</th><th className="table-th">Status</th>
                <th className="table-th">Paid at</th><th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="table-td font-mono text-xs">{p.transactionId}</td>
                  <td className="table-td">{p.user?.name || '-'}<p className="text-xs text-slate-500">{p.user?.email}</p></td>
                  <td className="table-td">{p.booking?.vehicle?.name || '-'}<p className="text-xs text-slate-500">Booking: {p.booking?.status || '-'}</p></td>
                  <td className="table-td">{capitalize(p.paymentMethod)}</td>
                  <td className="table-td font-medium">{formatCurrency(p.amount)}</td>
                  <td className="table-td"><StatusBadge status={p.status} /></td>
                  <td className="table-td text-xs">{formatDateTime(p.paidAt)}</td>
                  <td className="table-td whitespace-nowrap">
                    {NEXT_ACTIONS[p.status].length === 0 && <span className="text-xs text-slate-400">No actions</span>}
                    {NEXT_ACTIONS[p.status].map((a) => (
                      <button key={a.status} type="button" className={`${a.cls} btn-sm mr-2`} disabled={busyId === p._id} onClick={() => changeStatus(p, a.status)}>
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
