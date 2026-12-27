import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { bookingApi, vehicleApi } from '../api/services';
import Spinner from '../components/Spinner';
import VehicleImage from '../components/VehicleImage';
import EmptyState from '../components/EmptyState';
import { Input, TextArea } from '../components/FormField';
import { daysBetween, formatCurrency, formatDate, getErrorMessage, isoDate } from '../utils/format';

export default function BookingFormPage() {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    startDate: isoDate(1), endDate: isoDate(3), pickupLocation: '', returnLocation: '', note: '',
  });
  const [errors, setErrors] = useState({});
  const [availability, setAvailability] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');
    vehicleApi
      .get(vehicleId)
      .then((res) => { if (!ignore) setVehicle(res.data); })
      .catch((error) => { if (!ignore) setLoadError(getErrorMessage(error)); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [vehicleId]);

  // Live availability + server-calculated price whenever the dates change.
  useEffect(() => {
    setAvailability(null);
    setChecking(false);
    if (!form.startDate || !form.endDate || form.startDate >= form.endDate) return undefined;
    let ignore = false;
    setChecking(true);
    const timer = setTimeout(() => {
      vehicleApi
        .availability(vehicleId, { startDate: form.startDate, endDate: form.endDate })
        .then((res) => !ignore && setAvailability({ ...res.data, message: res.message }))
        .catch((error) => !ignore && setAvailability({ available: false, message: getErrorMessage(error) }))
        .finally(() => !ignore && setChecking(false));
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [form.startDate, form.endDate, vehicleId]);

  const set = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.startDate) next.startDate = 'Pickup date is required';
    else if (form.startDate < isoDate(0)) next.startDate = 'Pickup date cannot be in the past';
    if (!form.endDate) next.endDate = 'Return date is required';
    else if (form.startDate && form.endDate <= form.startDate) next.endDate = 'Return date must be after pickup date';
    if (form.pickupLocation.trim().length < 2) next.pickupLocation = 'Pickup location is required';
    if (form.returnLocation.trim().length < 2) next.returnLocation = 'Return location is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await bookingApi.create({ vehicle: vehicleId, ...form });
      toast.success('Booking created! It is now pending confirmation.');
      navigate('/my-bookings');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner fullPage />;
  if (loadError || !vehicle) {
    return <EmptyState title="Vehicle unavailable">
      <p className="mb-3">{loadError || 'The vehicle could not be loaded.'}</p>
      <button type="button" className="btn-secondary" onClick={() => navigate('/')}>Back to vehicles</button>
    </EmptyState>;
  }

  const estimatedDays = daysBetween(form.startDate, form.endDate);

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <form onSubmit={handleSubmit} className="card space-y-4 p-6 lg:col-span-2" noValidate>
        <h1 className="text-2xl font-bold">Book {vehicle.name}</h1>
        <p className="text-sm text-slate-500">
          Rentals are charged per calendar day: pickup day counts, return day does not.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Pickup date" name="startDate" type="date" min={isoDate(0)} value={form.startDate} onChange={set('startDate')} error={errors.startDate} />
          <Input label="Return date" name="endDate" type="date" min={form.startDate || isoDate(1)} value={form.endDate} onChange={set('endDate')} error={errors.endDate} />
          <Input label="Pickup location" name="pickupLocation" placeholder="e.g. Airport Terminal 1" value={form.pickupLocation} onChange={set('pickupLocation')} error={errors.pickupLocation} />
          <Input label="Return location" name="returnLocation" placeholder="e.g. City Center Office" value={form.returnLocation} onChange={set('returnLocation')} error={errors.returnLocation} />
        </div>
        <TextArea label="Note (optional)" name="note" maxLength={500} value={form.note} onChange={set('note')} />

        {checking && <p className="text-sm text-slate-500">Checking availability...</p>}
        {availability && (
          <p className={`rounded-lg p-3 text-sm ${availability.available ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
            {availability.message}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting || checking || !availability?.available}>
          {submitting ? 'Booking...' : 'Confirm booking request'}
        </button>
      </form>

      <aside className="card h-fit overflow-hidden">
        <VehicleImage vehicle={vehicle} className="h-40" />
        <div className="space-y-2 p-4 text-sm">
          <h2 className="text-base font-semibold">{vehicle.name}</h2>
          <div className="flex justify-between"><span>Price per day</span><span>{formatCurrency(vehicle.pricePerDay)}</span></div>
          <div className="flex justify-between"><span>Days</span><span>{availability?.totalDays ?? (estimatedDays > 0 ? estimatedDays : '-')}</span></div>
          <div className="flex justify-between text-slate-500">
            <span>Calculation</span>
            <span>{availability ? `${availability.totalDays} × ${formatCurrency(availability.pricePerDay)}` : 'Check dates for a quote'}</span>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <span>Total</span>
            <span>{availability?.totalPrice !== undefined ? formatCurrency(availability.totalPrice) : '-'}</span>
          </div>
          <p className="text-xs text-slate-500">The final price is calculated by the server.</p>
          {vehicle.bookedRanges?.length > 0 && (
            <div className="border-t pt-2">
              <p className="mb-1 font-medium">Unavailable dates</p>
              {vehicle.bookedRanges.map((r) => (
                <p key={`${r.startDate}-${r.endDate}`} className="text-xs text-slate-500">{formatDate(r.startDate)} &rarr; {formatDate(r.endDate)}</p>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
