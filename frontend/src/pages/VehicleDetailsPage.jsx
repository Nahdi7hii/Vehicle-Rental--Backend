import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { vehicleApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import VehicleImage from '../components/VehicleImage';
import EmptyState from '../components/EmptyState';
import { capitalize, formatCurrency, formatDate, getErrorMessage } from '../utils/format';

export default function VehicleDetailsPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');
    vehicleApi
      .get(id)
      .then((res) => { if (!ignore) setVehicle(res.data); })
      .catch((err) => { if (!ignore) setError(getErrorMessage(err)); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [id]);

  if (loading) return <Spinner fullPage />;
  if (error) return <EmptyState title={error}><Link to="/" className="text-blue-600">Back to vehicles</Link></EmptyState>;

  const specs = [
    ['Category', vehicle.category?.name || '-'],
    ['Brand', vehicle.brand],
    ['Model', vehicle.model],
    ['Year', vehicle.year],
    ['Fuel', capitalize(vehicle.fuelType)],
    ['Transmission', capitalize(vehicle.transmission)],
    ['Seats', vehicle.seatingCapacity],
    ['Registration', vehicle.registrationNumber],
    ['Pickup location', vehicle.location || '-'],
  ];

  const handleBook = () => {
    if (!user) navigate('/login', { state: { from: `/book/${vehicle._id}` } });
    else navigate(`/book/${vehicle._id}`);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      <div className="card overflow-hidden lg:col-span-3">
        <VehicleImage vehicle={vehicle} className="h-72 sm:h-96" />
      </div>
      <div className="space-y-6 lg:col-span-2">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{vehicle.name}</h1>
            <StatusBadge status={vehicle.status} />
          </div>
          <p className="mt-2 text-2xl font-bold text-blue-700">
            {formatCurrency(vehicle.pricePerDay)} <span className="text-base font-normal text-slate-500">/ day</span>
          </p>
        </div>

        {vehicle.description && <p className="text-slate-600">{vehicle.description}</p>}
        {vehicle.features?.length > 0 && (
          <div>
            <h2 className="mb-2 font-semibold">Included features</h2>
            <ul className="flex flex-wrap gap-2">
              {vehicle.features.map((feature) => <li key={feature} className="list-none rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-700">{feature}</li>)}
            </ul>
          </div>
        )}

        <dl className="card grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-sm">
          {specs.map(([label, value]) => (
            <div key={label}>
              <dt className="text-slate-500">{label}</dt>
              <dd className="font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="card p-4">
          <h2 className="mb-2 font-semibold">Already booked dates</h2>
          {vehicle.bookedRanges?.length ? (
            <ul className="space-y-1 text-sm text-slate-600">
              {vehicle.bookedRanges.map((r) => (
                <li key={`${r.startDate}-${r.endDate}`}>{formatDate(r.startDate)} &rarr; {formatDate(r.endDate)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No upcoming bookings - all dates are open.</p>
          )}
        </div>

        {vehicle.status === 'maintenance' ? (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">This vehicle is under maintenance and cannot be booked right now.</p>
        ) : isAdmin ? (
          <Link to="/admin/vehicles" className="btn-secondary w-full">Manage in admin panel</Link>
        ) : (
          <button type="button" className="btn-primary w-full" onClick={handleBook}>Book this vehicle</button>
        )}
      </div>
    </div>
  );
}
