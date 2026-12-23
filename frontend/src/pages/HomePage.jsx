import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { categoryApi, vehicleApi } from '../api/services';
import VehicleCard from '../components/VehicleCard';
import Spinner from '../components/Spinner';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { getErrorMessage, isoDate } from '../utils/format';

const INITIAL_FILTERS = {
  search: '', category: '', fuelType: '', transmission: '', minPrice: '', maxPrice: '',
  minSeats: '', startDate: '', endDate: '', available: 'true', sort: '',
};

export default function HomePage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [applied, setApplied] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryApi.list().then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    // Only send filters that have a value. Date filter needs both dates.
    const params = Object.fromEntries(Object.entries(applied).filter(([, v]) => v !== ''));
    if (!params.startDate || !params.endDate) {
      delete params.startDate;
      delete params.endDate;
    } else {
      delete params.available; // date filter already checks real availability
    }
    vehicleApi
      .list({ ...params, page, limit: 9 })
      .then((res) => {
        if (ignore) return;
        setVehicles(res.data);
        setPagination(res.pagination);
      })
      .catch((error) => !ignore && toast.error(getErrorMessage(error)))
      .finally(() => !ignore && setLoading(false));
    return () => { ignore = true; };
  }, [applied, page]);

  const set = (field) => (e) => setFilters({ ...filters, [field]: e.target.value });

  const applyFilters = (e) => {
    e.preventDefault();
    if (filters.startDate && filters.endDate && filters.startDate >= filters.endDate) {
      toast.error('Return date must be after pickup date');
      return;
    }
    setPage(1);
    setApplied(filters);
  };

  const reset = () => {
    setFilters(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    setPage(1);
  };

  return (
    <div>
      <PageHeader title="Find your next ride" subtitle="Browse our fleet and book for the dates you need." />

      <form onSubmit={applyFilters} className="card mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input className="input lg:col-span-2" placeholder="Search name, brand or model" value={filters.search} onChange={set('search')} />
        <select className="input" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select className="input" value={filters.fuelType} onChange={set('fuelType')}>
          <option value="">Any fuel</option>
          <option value="petrol">Petrol</option>
          <option value="diesel">Diesel</option>
          <option value="electric">Electric</option>
          <option value="hybrid">Hybrid</option>
        </select>
        <select className="input" value={filters.transmission} onChange={set('transmission')}>
          <option value="">Any transmission</option>
          <option value="automatic">Automatic</option>
          <option value="manual">Manual</option>
        </select>
        <select className="input" value={filters.minSeats} onChange={set('minSeats')}>
          <option value="">Any seats</option>
          {[2, 4, 5, 7, 10].map((n) => <option key={n} value={n}>{n}+ seats</option>)}
        </select>
        <input className="input" type="number" min="0" placeholder="Min $/day" value={filters.minPrice} onChange={set('minPrice')} />
        <input className="input" type="number" min="0" placeholder="Max $/day" value={filters.maxPrice} onChange={set('maxPrice')} />
        <label className="flex flex-col text-xs text-slate-500">Pickup
          <input className="input" type="date" min={isoDate(0)} value={filters.startDate} onChange={set('startDate')} />
        </label>
        <label className="flex flex-col text-xs text-slate-500">Return
          <input className="input" type="date" min={filters.startDate || isoDate(1)} value={filters.endDate} onChange={set('endDate')} />
        </label>
        <select className="input self-end" value={filters.sort} onChange={set('sort')}>
          <option value="">Newest first</option>
          <option value="pricePerDay">Price: low to high</option>
          <option value="-pricePerDay">Price: high to low</option>
          <option value="-year">Year: newest</option>
          <option value="name">Name A-Z</option>
        </select>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-600">
          <input type="checkbox" checked={filters.available === 'true'} onChange={(e) => setFilters({ ...filters, available: e.target.checked ? 'true' : '' })} />
          Available now only
        </label>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-6 lg:justify-end">
          <button type="button" className="btn-secondary" onClick={reset}>Reset</button>
          <button type="submit" className="btn-primary">Search</button>
        </div>
      </form>

      {loading ? (
        <Spinner label="Loading vehicles..." />
      ) : vehicles.length === 0 ? (
        <EmptyState title="No vehicles match your filters">Try widening your search or different dates.</EmptyState>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((v) => <VehicleCard key={v._id} vehicle={v} />)}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
