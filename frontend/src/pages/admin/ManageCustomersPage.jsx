import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { customerApi } from '../../api/services';
import Spinner from '../../components/Spinner';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import LoadError from '../../components/LoadError';
import Modal from '../../components/Modal';
import { Input } from '../../components/FormField';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ManageCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    customerApi
      .list({ page, limit: 15, search: search || undefined })
      .then((res) => { setCustomers(res.data); setPagination(res.pagination); })
      .catch((error) => {
        const message = getErrorMessage(error);
        setCustomers([]);
        setPagination(null);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(load, [load]);

  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, email: c.email, phone: c.phone || '', address: c.address || '' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) { toast.error('Name must be at least 2 characters'); return; }
    setSaving(true);
    try {
      await customerApi.update(editing._id, form);
      toast.success('Customer updated');
      setEditing(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer ${c.name}?`)) return;
    try {
      await customerApi.remove(c._id);
      toast.success('Customer deleted');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Customer management"
        action={<input className="input w-64" placeholder="Search name, email, phone" aria-label="Search customers" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} />}
      />
      {loading ? <Spinner /> : loadError ? <LoadError message={loadError} onRetry={load} /> : customers.length === 0 ? <EmptyState title="No customers found" /> : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-th">Name</th><th className="table-th">Email</th><th className="table-th">Phone</th>
                <th className="table-th">Address</th><th className="table-th">Joined</th><th className="table-th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c._id}>
                  <td className="table-td font-medium">{c.name}</td>
                  <td className="table-td">{c.email}</td>
                  <td className="table-td">{c.phone || '-'}</td>
                  <td className="table-td">{c.address || '-'}</td>
                  <td className="table-td">{formatDate(c.createdAt)}</td>
                  <td className="table-td whitespace-nowrap text-right">
                    <button type="button" className="btn-secondary btn-sm mr-2" onClick={() => openEdit(c)}>Edit</button>
                    <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pagination={pagination} onPageChange={setPage} />

      <Modal open={Boolean(editing)} title="Edit customer" onClose={() => setEditing(null)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" name="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" name="address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
