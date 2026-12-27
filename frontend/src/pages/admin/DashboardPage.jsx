import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { dashboardApi } from '../../api/services';
import Spinner from '../../components/Spinner';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadError from '../../components/LoadError';
import PageHeader from '../../components/PageHeader';
import { formatCurrency, formatDate, getErrorMessage } from '../../utils/format';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = () => {
    setLoading(true);
    setLoadError('');
    dashboardApi
      .stats()
      .then((res) => setStats(res.data))
      .catch((error) => {
        const message = getErrorMessage(error);
        setStats(null);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading && !stats) return <Spinner fullPage label="Loading statistics..." />;
  if (!stats) return <LoadError message={loadError} onRetry={load} />;

  const { vehicles, customers, bookings, revenue, recentBookings, mostRentedVehicles } = stats;

  return (
    <div className="space-y-8">
      <PageHeader title="Admin dashboard" subtitle="Live figures from the database." action={<button type="button" className="btn-secondary" onClick={load}>Refresh</button>} />

      <section>
        <h2 className="mb-3 font-semibold text-slate-700">Fleet</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total vehicles" value={vehicles.total} />
          <StatCard label="Available" value={vehicles.available} accent="text-green-700" />
          <StatCard label="Rented" value={vehicles.rented} accent="text-amber-700" />
          <StatCard label="Maintenance" value={vehicles.maintenance} accent="text-red-700" />
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-slate-700">Bookings & revenue</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total revenue" value={formatCurrency(revenue.total)} hint={`${revenue.paidPayments} paid payment(s)`} accent="text-blue-700" />
          <StatCard label="Customers" value={customers.total} />
          <StatCard label="Total bookings" value={bookings.total} hint={`${bookings.active} active right now`} />
          <StatCard label="Pending" value={bookings.pending} accent="text-yellow-700" />
          <StatCard label="Confirmed" value={bookings.confirmed} accent="text-blue-700" />
          <StatCard label="Completed" value={bookings.completed} accent="text-green-700" />
          <StatCard label="Cancelled" value={bookings.cancelled} accent="text-slate-500" />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-x-auto p-4">
          <h2 className="mb-3 font-semibold">Recent bookings</h2>
          {recentBookings.length === 0 ? <p className="text-sm text-slate-500">No bookings yet.</p> : (
            <ul className="divide-y divide-slate-100">
              {recentBookings.map((b) => (
                <li key={b._id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <p className="font-medium">{b.vehicle?.name || 'Vehicle removed'}</p>
                    <p className="text-xs text-slate-500">{b.user?.name || 'Deleted user'} &middot; {formatDate(b.startDate)} &rarr; {formatDate(b.endDate)}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={b.status} />
                    <p className="text-xs text-slate-500">{formatCurrency(b.totalPrice)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Most rented vehicles</h2>
          {mostRentedVehicles.length === 0 ? <p className="text-sm text-slate-500">No confirmed rentals yet.</p> : (
            <table className="min-w-full text-sm">
              <thead>
                <tr><th className="table-th">Vehicle</th><th className="table-th">Bookings</th><th className="table-th">Days</th><th className="table-th">Value</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mostRentedVehicles.map((v) => (
                  <tr key={v.vehicleId}>
                    <td className="table-td">{v.name}<span className="block text-xs text-slate-500">{v.registrationNumber}</span></td>
                    <td className="table-td">{v.bookings}</td>
                    <td className="table-td">{v.rentalDays}</td>
                    <td className="table-td">{formatCurrency(v.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
