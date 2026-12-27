import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import VehicleImage from './VehicleImage';
import { capitalize, formatCurrency } from '../utils/format';

export default function VehicleCard({ vehicle }) {
  return (
    <Link to={`/vehicles/${vehicle._id}`} className="card vehicle-card overflow-hidden">
      <VehicleImage vehicle={vehicle} />
      <div className="vehicle-card__body space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">{vehicle.name}</h3>
            <p className="text-sm text-slate-500">{vehicle.brand} {vehicle.model} &middot; {vehicle.year}</p>
          </div>
          <StatusBadge status={vehicle.status} />
        </div>
        {vehicle.location && <p className="m-0 text-sm text-slate-600">{vehicle.location}</p>}
        {vehicle.description && <p className="line-clamp-2 text-sm text-slate-600">{vehicle.description}</p>}
        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="rounded bg-slate-100 px-2 py-0.5">{vehicle.category?.name || 'Uncategorised'}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5">{capitalize(vehicle.fuelType)}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5">{capitalize(vehicle.transmission)}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5">{vehicle.seatingCapacity} seats</span>
        </div>
        {vehicle.features?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {vehicle.features.slice(0, 3).map((feature) => (
              <span key={feature} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{feature}</span>
            ))}
          </div>
        )}
        <p className="vehicle-card__price text-lg font-bold text-blue-700">
          {formatCurrency(vehicle.pricePerDay)} <span className="text-sm font-normal text-slate-500">/ day</span>
        </p>
      </div>
    </Link>
  );
}
