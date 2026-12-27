import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { categoryApi, vehicleApi } from '../api/services';
import VehicleCard from '../components/VehicleCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { formatCurrency, getErrorMessage, isoDate } from '../utils/format';

const INITIAL_FILTERS = {
  search: '', category: '', fuelType: '', transmission: '', minPrice: '', maxPrice: '',
  minSeats: '', startDate: '', endDate: '', available: '', sort: 'newest',
};

function VehicleSkeleton() {
  return (
    <div className="vehicle-skeleton" aria-hidden="true">
      <div className="vehicle-skeleton__block h-44" />
      <div className="space-y-4 p-4">
        <div className="vehicle-skeleton__block h-5 w-3/4 rounded" />
        <div className="vehicle-skeleton__block h-4 w-1/2 rounded" />
        <div className="vehicle-skeleton__block h-6 w-1/3 rounded" />
      </div>
    </div>
  );
}

export default function HomePage() {
  const location = useLocation();
  const fleetRef = useRef(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [applied, setApplied] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [featuredVehicles, setFeaturedVehicles] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState('');
  const [fleetStats, setFleetStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [discoveryReload, setDiscoveryReload] = useState(0);
  const [fleetReload, setFleetReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filterError, setFilterError] = useState('');

  const scrollToFleet = useCallback(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    fleetRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    if (location.hash !== '#fleet') return undefined;
    setFilters(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    setFilterError('');
    setPage(1);
    if (statsLoading || featuredLoading || categoriesLoading) return undefined;
    const frame = window.requestAnimationFrame(scrollToFleet);
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, scrollToFleet, statsLoading, featuredLoading, categoriesLoading]);

  useEffect(() => {
    let ignore = false;
    setCategoriesLoading(true);
    setFeaturedLoading(true);
    setStatsLoading(true);
    setCategoriesError('');
    setFeaturedError('');
    setStatsError('');
    categoryApi.list()
      .then((res) => !ignore && setCategories(res.data))
      .catch((error) => !ignore && setCategoriesError(getErrorMessage(error)))
      .finally(() => !ignore && setCategoriesLoading(false));
    vehicleApi.list({ limit: 4, sort: 'newest' })
      .then((res) => !ignore && setFeaturedVehicles(res.data))
      .catch((error) => !ignore && setFeaturedError(getErrorMessage(error)))
      .finally(() => !ignore && setFeaturedLoading(false));
    vehicleApi.stats()
      .then((res) => !ignore && setFleetStats(res.data))
      .catch((error) => !ignore && setStatsError(getErrorMessage(error)))
      .finally(() => !ignore && setStatsLoading(false));
    return () => { ignore = true; };
  }, [discoveryReload]);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');
    const params = Object.fromEntries(Object.entries(applied).filter(([, value]) => value !== ''));
    if (!params.startDate && !params.endDate) {
      delete params.startDate;
      delete params.endDate;
    }

    vehicleApi
      .list({ ...params, page, limit: 9 })
      .then((res) => {
        if (ignore) return;
        setVehicles(res.data);
        setPagination(res.pagination);
      })
      .catch((error) => {
        if (!ignore) setLoadError(getErrorMessage(error));
      })
      .finally(() => !ignore && setLoading(false));
    return () => { ignore = true; };
  }, [applied, page, fleetReload]);

  const set = (field) => (event) => {
    const value = event.target.value;
    setFilters((current) => ({ ...current, [field]: value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    if (Boolean(filters.startDate) !== Boolean(filters.endDate)) {
      setFilterError('Choose both pickup and return dates, or clear both.');
      return;
    }
    if (filters.startDate && filters.endDate && filters.startDate >= filters.endDate) {
      setFilterError('Return date must be after pickup date.');
      return;
    }
    if (filters.minPrice && filters.maxPrice && Number(filters.minPrice) > Number(filters.maxPrice)) {
      setFilterError('Minimum daily price cannot exceed the maximum.');
      return;
    }
    setFilterError('');
    setPage(1);
    setApplied({ ...filters });
  };

  const reset = () => {
    setFilters(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    setFilterError('');
    setPage(1);
  };

  const exploreFleet = () => {
    reset();
    window.requestAnimationFrame(scrollToFleet);
  };

  const browseCategory = (categoryId) => {
    const next = { ...INITIAL_FILTERS, category: categoryId };
    setFilters(next);
    setApplied(next);
    setFilterError('');
    setPage(1);
    window.requestAnimationFrame(scrollToFleet);
  };

  const retryDiscovery = () => setDiscoveryReload((value) => value + 1);

  return (
    <div className="space-y-9">
      <section className="home-hero" aria-labelledby="home-title">
        <div>
          <p className="home-hero__eyebrow">RentWheels · Vehicle rentals</p>
          <h1 id="home-title" className="home-hero__title">A better way to get there.</h1>
          <p className="home-hero__copy">
            Find the right vehicle for your trip, compare clear daily rates, and check dates before you book.
          </p>
          <a href="#fleet" className="btn-primary" onClick={exploreFleet}>Explore the Fleet</a>
        </div>
        <div className="home-hero__details" aria-label="Rental benefits">
          <div className="home-hero__detail">
            <span className="home-hero__mark" aria-hidden="true">1</span>
            <span><strong>Choose your ride</strong>Filter by vehicle type, seats, and daily budget.</span>
          </div>
          <div className="home-hero__detail">
            <span className="home-hero__mark" aria-hidden="true">2</span>
            <span><strong>Check your dates</strong>See availability and a server-calculated estimate.</span>
          </div>
          <div className="home-hero__detail">
            <span className="home-hero__mark" aria-hidden="true">3</span>
            <span><strong>Book with clarity</strong>Track your booking and simulated payment in one place.</span>
          </div>
        </div>
      </section>

      <section aria-label="Live fleet statistics">
        {statsLoading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Loading fleet statistics" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="fleet-stat vehicle-skeleton__block h-20" />)}
          </div>
        ) : statsError ? (
          <EmptyState title="Fleet statistics are unavailable">
            <p className="mb-3">{statsError}</p>
            <button type="button" className="btn-secondary" onClick={retryDiscovery}>Retry</button>
          </EmptyState>
        ) : fleetStats && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="fleet-stat"><p className="m-0 text-sm text-slate-500">Vehicles in fleet</p><p className="mb-0 mt-1 text-2xl font-bold">{fleetStats.totalVehicles}</p></div>
            <div className="fleet-stat"><p className="m-0 text-sm text-slate-500">Available now</p><p className="mb-0 mt-1 text-2xl font-bold">{fleetStats.availableVehicles}</p></div>
            <div className="fleet-stat"><p className="m-0 text-sm text-slate-500">Vehicle categories</p><p className="mb-0 mt-1 text-2xl font-bold">{fleetStats.categoryCount}</p></div>
            <div className="fleet-stat"><p className="m-0 text-sm text-slate-500">Starting daily rate</p><p className="mb-0 mt-1 text-2xl font-bold">{fleetStats.startingPricePerDay == null ? '—' : formatCurrency(fleetStats.startingPricePerDay)}</p></div>
          </div>
        )}
      </section>

      <section aria-labelledby="featured-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><p className="home-hero__eyebrow mb-1">Picked from the live fleet</p><h2 id="featured-title" className="text-xl font-bold">Featured vehicles</h2></div>
          <a href="#fleet" className="font-semibold text-blue-700 hover:underline" onClick={exploreFleet}>View the full fleet</a>
        </div>
        {featuredLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading featured vehicles" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <VehicleSkeleton key={index} />)}
          </div>
        ) : featuredError ? (
          <EmptyState title="Featured vehicles are unavailable">
            <p className="mb-3">{featuredError}</p>
            <button type="button" className="btn-secondary" onClick={retryDiscovery}>Retry</button>
          </EmptyState>
        ) : featuredVehicles.length === 0 ? (
          <EmptyState title="No vehicles have been added yet">
            <p className="m-0">Fleet listings will appear here as soon as they are added to the database.</p>
          </EmptyState>
        ) : (
          <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredVehicles.map((vehicle) => <VehicleCard key={vehicle._id} vehicle={vehicle} />)}
          </div>
        )}
      </section>

      <section aria-labelledby="categories-title">
        <div className="mb-4"><p className="home-hero__eyebrow mb-1">Choose your style</p><h2 id="categories-title" className="text-xl font-bold">Browse by category</h2></div>
        {categoriesLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Loading categories" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => <div key={index} className="fleet-stat vehicle-skeleton__block h-24" />)}
          </div>
        ) : categoriesError ? (
          <EmptyState title="Categories are unavailable">
            <p className="mb-3">{categoriesError}</p>
            <button type="button" className="btn-secondary" onClick={retryDiscovery}>Retry</button>
          </EmptyState>
        ) : categories.length === 0 ? (
          <EmptyState title="No vehicle categories yet" />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categories.map((category) => (
              <button key={category._id} type="button" className="category-card" onClick={() => browseCategory(category._id)}>
                <span className="block font-semibold text-slate-800">{category.name}</span>
                <span className="mt-1 block text-sm text-slate-500">{category.vehicleCount} vehicle{category.vehicleCount === 1 ? '' : 's'}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="browse-title">
        <div className="mb-4">
          <p className="home-hero__eyebrow">Browse</p>
          <h2 id="browse-title" className="text-xl font-bold text-slate-900">Find a vehicle</h2>
        </div>
        <form onSubmit={applyFilters} className="card grid gap-4 p-4 sm:p-5" noValidate>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="md:col-span-2">
              <span className="label">Search</span>
              <input className="input" type="search" placeholder="Name, brand or model" value={filters.search} onChange={set('search')} />
            </label>
            <label>
              <span className="label">Category</span>
              <select className="input" value={filters.category} onChange={set('category')}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
              </select>
            </label>
            <label>
              <span className="label">Fuel type</span>
              <select className="input" value={filters.fuelType} onChange={set('fuelType')}>
                <option value="">Any fuel</option>
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
                <option value="electric">Electric</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </label>
            <label>
              <span className="label">Transmission</span>
              <select className="input" value={filters.transmission} onChange={set('transmission')}>
                <option value="">Any transmission</option>
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
              </select>
            </label>
            <label>
              <span className="label">Minimum seats</span>
              <select className="input" value={filters.minSeats} onChange={set('minSeats')}>
                <option value="">Any capacity</option>
                {[2, 4, 5, 7, 10].map((number) => <option key={number} value={number}>{number}+ seats</option>)}
              </select>
            </label>
            <label>
              <span className="label">Min. price / day</span>
              <input className="input" type="number" min="0" step="1" inputMode="decimal" placeholder="$0" value={filters.minPrice} onChange={set('minPrice')} />
            </label>
            <label>
              <span className="label">Max. price / day</span>
              <input className="input" type="number" min="0" step="1" inputMode="decimal" placeholder="No limit" value={filters.maxPrice} onChange={set('maxPrice')} />
            </label>
            <label>
              <span className="label">Pickup date</span>
              <input className="input" type="date" min={isoDate(0)} value={filters.startDate} onChange={set('startDate')} />
            </label>
            <label>
              <span className="label">Return date</span>
              <input className="input" type="date" min={filters.startDate || isoDate(1)} value={filters.endDate} onChange={set('endDate')} />
            </label>
            <label>
              <span className="label">Sort by</span>
              <select className="input" value={filters.sort} onChange={set('sort')}>
                <option value="newest">Newest first</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-blue-700"
                checked={filters.available === 'true'}
                onChange={(event) => setFilters((current) => ({ ...current, available: event.target.checked ? 'true' : '' }))}
              />
              Available now
            </label>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <button type="button" className="btn-secondary flex-1 sm:flex-none" onClick={reset}>Clear filters</button>
              <button type="submit" className="btn-primary flex-1 sm:flex-none">Apply filters</button>
            </div>
          </div>
          {filterError && <p className="m-0 text-sm font-medium text-red-700" role="alert">{filterError}</p>}
        </form>
      </section>

      <section id="fleet" ref={fleetRef} aria-labelledby="fleet-title" className="scroll-mt-24">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="home-hero__eyebrow mb-1">The fleet</p>
            <h2 id="fleet-title" className="text-xl font-bold text-slate-900">Fleet catalog</h2>
          </div>
          {!loading && !loadError && pagination && (
            <p className="m-0 text-sm text-slate-500">{pagination.total} vehicle{pagination.total === 1 ? '' : 's'} found</p>
          )}
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading vehicles" aria-busy="true">
            {Array.from({ length: 6 }, (_, index) => <VehicleSkeleton key={index} />)}
          </div>
        ) : loadError ? (
          <EmptyState title="We couldn't load the fleet">
            <p className="mb-3">{loadError}</p>
            <button type="button" className="btn-secondary" onClick={() => setFleetReload((value) => value + 1)}>Try again</button>
          </EmptyState>
        ) : vehicles.length === 0 ? (
          <EmptyState title="No vehicles match these filters">
            <p className="mb-3">Try widening your search or choosing different dates.</p>
            <button type="button" className="btn-secondary" onClick={reset}>Clear filters</button>
          </EmptyState>
        ) : (
          <>
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => <VehicleCard key={vehicle._id} vehicle={vehicle} />)}
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
