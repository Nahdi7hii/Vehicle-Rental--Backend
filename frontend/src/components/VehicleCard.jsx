import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import VehicleImage from './VehicleImage';
import { capitalize, formatCurrency } from '../utils/format';

export default function VehicleCard({ vehicle }) {
  return (
    <Link to={`/vehicles/${vehicle._id}`} className="card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <VehicleImage vehicle={vehicle} />
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">{vehicle.name}</h3>
            <p className="text-sm text-slate-500">{vehicle.brand} {vehicle.model} &middot; {vehicle.year}</p>
          </div>
          <StatusBadge status={vehicle.status} />
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="rounded bg-slate-100 px-2 py-0.5">{vehicle.category?.name || 'Uncategorised'}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5">{capitalize(vehicle.fuelType)}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5">{capitalize(vehicle.transmission)}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5">{vehicle.seatingCapacity} seats</span>
        </div>
        <p className="text-lg font-bold text-blue-700">
          {formatCurrency(vehicle.pricePerDay)} <span className="text-sm font-normal text-slate-500">/ day</span>
        </p>
      </div>
    </Link>
  );
}
