import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { categoryApi } from '../../api/services';
import Spinner from '../../components/Spinner';
import PageHeader from '../../components/PageHeader';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import { Input, TextArea } from '../../components/FormField';
import { getErrorMessage } from '../../utils/format';

const EMPTY = { name: '', description: '' };

export default function ManageCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    categoryApi
      .list()
      .then((res) => setCategories(res.data))
      .catch((err) => {
        const message = getErrorMessage(err);
        setCategories([]);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const reset = () => { setForm(EMPTY); setEditingId(null); setError(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) { setError('Name must be at least 2 characters'); return; }
    setSaving(true);
    try {
      if (editingId) await categoryApi.update(editingId, form);
      else await categoryApi.create(form);
      toast.success(editingId ? 'Category updated' : 'Category created');
      reset();
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await categoryApi.remove(c._id);
      toast.success('Category deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Category management" subtitle="Categories in use by vehicles cannot be deleted." />
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="card h-fit space-y-4 p-6" noValidate>
          <h2 className="font-semibold">{editingId ? 'Edit category' : 'New category'}</h2>
          <Input label="Name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={error} />
          <TextArea label="Description" name="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex gap-2">
            {editingId && <button type="button" className="btn-secondary flex-1" onClick={reset}>Cancel</button>}
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>

        <div className="lg:col-span-2">
          {loading ? <Spinner /> : loadError ? <LoadError message={loadError} onRetry={load} /> : categories.length === 0 ? <EmptyState title="No categories yet" /> : (
            <div className="card divide-y divide-slate-100">
              {categories.map((c) => (
                <div key={c._id} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-medium">{c.name} <span className="text-xs font-normal text-slate-500">({c.vehicleCount} vehicle{c.vehicleCount === 1 ? '' : 's'})</span></p>
                    <p className="text-sm text-slate-500">{c.description || 'No description'}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" className="btn-secondary btn-sm" onClick={() => { setEditingId(c._id); setForm({ name: c.name, description: c.description || '' }); setError(''); }}>Edit</button>
                    <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(c)} disabled={c.vehicleCount > 0} title={c.vehicleCount > 0 ? 'In use by vehicles' : ''}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
