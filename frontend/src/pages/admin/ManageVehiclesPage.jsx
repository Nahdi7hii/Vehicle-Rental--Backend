import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { categoryApi, vehicleApi } from '../../api/services';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import { Input, Select, TextArea } from '../../components/FormField';
import { capitalize, formatCurrency, getErrorMessage } from '../../utils/format';

const EMPTY_FORM = {
  name: '', brand: '', model: '', registrationNumber: '', category: '', description: '', image: '', location: '', features: '',
  pricePerDay: '', fuelType: 'petrol', transmission: 'automatic', seatingCapacity: 5, year: new Date().getFullYear(), status: 'available',
};
const option = (v) => ({ value: v, label: capitalize(v) });

export default function ManageVehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    vehicleApi
      .list({ page, limit: 10, search: search || undefined })
      .then((res) => { setVehicles(res.data); setPagination(res.pagination); })
      .catch((error) => {
        const message = getErrorMessage(error);
        setVehicles([]);
        setPagination(null);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(load, [load]);
  const loadCategories = useCallback(() => {
    setCategoryError('');
    categoryApi
      .list()
      .then((res) => setCategories(res.data))
      .catch((error) => setCategoryError(getErrorMessage(error)));
  }, []);
  useEffect(() => { loadCategories(); }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      name: v.name, brand: v.brand, model: v.model, registrationNumber: v.registrationNumber,
      category: v.category?._id || '', description: v.description || '', image: v.image || '',
      location: v.location || '', features: (v.features || []).join(', '),
      pricePerDay: v.pricePerDay, fuelType: v.fuelType, transmission: v.transmission,
      seatingCapacity: v.seatingCapacity, year: v.year, status: v.status,
    });
    setErrors({});
    setModalOpen(true);
  };

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const validate = () => {
    const next = {};
    ['name', 'brand', 'model', 'registrationNumber'].forEach((f) => { if (!String(form[f]).trim()) next[f] = 'Required'; });
    if (!form.category) next.category = 'Choose a category';
    if (!(Number(form.pricePerDay) >= 1)) next.pricePerDay = 'Must be at least 1';
    if (!(Number(form.seatingCapacity) >= 1)) next.seatingCapacity = 'Must be at least 1';
    if (!(Number(form.year) >= 1980)) next.year = 'Must be 1980 or later';
    if (form.image && !(/^https?:\/\//.test(form.image) || /^\/vehicles\/[a-z0-9-]+\.svg$/i.test(form.image))) {
      next.image = 'Use an HTTP(S) URL or a local /vehicles/*.svg asset';
    }
    if (form.features.split(',').filter((feature) => feature.trim()).length > 8) next.features = 'Use at most 8 comma-separated features';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const payload = {
      ...form,
      pricePerDay: Number(form.pricePerDay),
      seatingCapacity: Number(form.seatingCapacity),
      year: Number(form.year),
      features: form.features.split(',').map((feature) => feature.trim()).filter(Boolean),
    };
    // "rented" is controlled by bookings, so don't send it back unchanged.
    if (payload.status === 'rented') delete payload.status;
    try {
      if (editing) await vehicleApi.update(editing._id, payload);
      else await vehicleApi.create(payload);
      toast.success(editing ? 'Vehicle updated' : 'Vehicle created');
      setModalOpen(false);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v) => {
    if (!window.confirm(`Delete ${v.name}? This cannot be undone.`)) return;
    try {
      await vehicleApi.remove(v._id);
      toast.success('Vehicle deleted');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const statusOptions = editing?.status === 'rented' ? ['rented', 'maintenance'] : ['available', 'maintenance'];

  return (
    <div>
      <PageHeader
        title="Vehicle management"
        action={(
          <div className="flex gap-2">
            <input className="input w-56" placeholder="Search..." aria-label="Search vehicles" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} />
            <button
              type="button"
              className="btn-primary"
              onClick={openCreate}
              disabled={categories.length === 0 || Boolean(categoryError)}
              title={categoryError || (categories.length === 0 ? 'Create a category first' : '')}
            >
              Add vehicle
            </button>
          </div>
        )}
      />

      {categoryError && (
        <p className="mb-4 text-sm text-red-700" role="alert">
          Categories could not be loaded. <button type="button" className="font-semibold underline" onClick={loadCategories}>Retry</button>
        </p>
      )}
      {loading ? <Spinner /> : loadError ? <LoadError message={loadError} onRetry={load} /> : vehicles.length === 0 ? <EmptyState title="No vehicles found" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Vehicle</th><th className="table-th">Reg. no</th><th className="table-th">Category</th>
                <th className="table-th">Specs</th><th className="table-th">Price/day</th><th className="table-th">Status</th><th className="table-th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v._id}>
                  <td className="table-td"><p className="font-medium">{v.name}</p><p className="text-xs text-slate-500">{v.brand} {v.model} &middot; {v.year}</p></td>
                  <td className="table-td font-mono text-xs">{v.registrationNumber}</td>
                  <td className="table-td">{v.category?.name || '-'}</td>
                  <td className="table-td text-xs">{capitalize(v.fuelType)}, {capitalize(v.transmission)}, {v.seatingCapacity} seats</td>
                  <td className="table-td">{formatCurrency(v.pricePerDay)}</td>
                  <td className="table-td"><StatusBadge status={v.status} /></td>
                  <td className="table-td whitespace-nowrap text-right">
                    <button type="button" className="btn-secondary btn-sm mr-2" onClick={() => openEdit(v)}>Edit</button>
                    <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(v)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={pagination} onPageChange={setPage} />

      <Modal open={modalOpen} title={editing ? 'Edit vehicle' : 'Add vehicle'} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Input label="Name" name="name" value={form.name} onChange={set('name')} error={errors.name} />
          <Input label="Registration number" name="registrationNumber" value={form.registrationNumber} onChange={set('registrationNumber')} error={errors.registrationNumber} />
          <Input label="Brand" name="brand" value={form.brand} onChange={set('brand')} error={errors.brand} />
          <Input label="Model" name="model" value={form.model} onChange={set('model')} error={errors.model} />
          <Select label="Category" name="category" value={form.category} onChange={set('category')} error={errors.category}
            placeholder="Select a category" options={categories.map((c) => ({ value: c._id, label: c.name }))} />
          <Input label="Price per day (USD)" name="pricePerDay" type="number" min="1" step="0.01" value={form.pricePerDay} onChange={set('pricePerDay')} error={errors.pricePerDay} />
          <Select label="Fuel type" name="fuelType" value={form.fuelType} onChange={set('fuelType')} options={['petrol', 'diesel', 'electric', 'hybrid'].map(option)} />
          <Select label="Transmission" name="transmission" value={form.transmission} onChange={set('transmission')} options={['automatic', 'manual'].map(option)} />
          <Input label="Seating capacity" name="seatingCapacity" type="number" min="1" max="60" value={form.seatingCapacity} onChange={set('seatingCapacity')} error={errors.seatingCapacity} />
          <Input label="Year" name="year" type="number" min="1980" value={form.year} onChange={set('year')} error={errors.year} />
          <Select label="Status" name="status" value={form.status} onChange={set('status')} options={statusOptions.map(option)} />
          <Input label="Image URL or local asset (optional)" name="image" value={form.image} onChange={set('image')} error={errors.image} placeholder="/vehicles/sedan.svg" />
          <Input label="Pickup location" name="location" value={form.location} onChange={set('location')} />
          <div className="sm:col-span-2">
            <TextArea label="Description" name="description" value={form.description} onChange={set('description')} />
          </div>
          <div className="sm:col-span-2">
            <TextArea label="Features (comma-separated, up to 8)" name="features" value={form.features} onChange={set('features')} error={errors.features} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save vehicle'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
