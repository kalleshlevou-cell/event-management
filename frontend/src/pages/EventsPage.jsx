import React, { useEffect, useMemo, useState } from 'react';
import { api, getToken } from '../api';
import EventCard from '../components/EventCard.jsx';
import BookingModal from '../components/BookingModal.jsx';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'festival', 'other'];

/** Dashboard: every upcoming event with search and filters. */
export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');

  const [bookingEvent, setBookingEvent] = useState(null);
  const [toast, setToast] = useState('');

  const loggedIn = Boolean(getToken());

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listEvents();
      setEvents(data.events || []);
    } catch (err) {
      setError(
        err.message.includes('Authentication') && !loggedIn
          ? 'Log in to browse and book events.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const refreshWithToast = (msg) => {
    showToast(msg);
    setBookingEvent(null);
    load();
  };

  const runSearch = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.searchEvents({
        q, category, dateFrom, dateTo, priceMin, priceMax,
      });
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setQ(''); setCategory(''); setDateFrom(''); setDateTo(''); setPriceMin(''); setPriceMax('');
    load();
  };

  const hasFilters = useMemo(
    () => q || category || dateFrom || dateTo || priceMin || priceMax,
    [q, category, dateFrom, dateTo, priceMin, priceMax]
  );

  return (
    <section>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Discover <span className="bg-gradient-to-r from-brand-300 to-fuchsia-400 bg-clip-text text-transparent">upcoming events</span>
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Live concerts, conferences, sports and more — book your seats in seconds.
        </p>
      </div>

      {/* Search & filters */}
      <form
        className="card mb-8 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-8"
        onSubmit={(e) => { e.preventDefault(); runSearch(); }}
      >
        <div className="lg:col-span-2">
          <label className="label">Search</label>
          <input className="input" placeholder="Name, venue or description" value={q}
            onChange={(e) => setQ(e.target.value)} />
        </div>
        <div>
          <label className="label">Category</label>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">From</label>
          <input type="date" className="input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div>
          <label className="label">Min price</label>
          <input type="number" min="0" className="input" value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)} placeholder="0" />
        </div>
        <div>
          <label className="label">Max price</label>
          <input type="number" min="0" className="input" value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)} placeholder="1000" />
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary w-full">Search</button>
          {hasFilters && (
            <button type="button" className="btn-ghost w-full" onClick={clearFilters}>Clear</button>
          )}
        </div>
      </form>

      {toast && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          ✓ {toast}
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          {error}{' '}
          {!loggedIn && (
            <a href="/login" className="font-bold underline">Log in</a>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card h-64 animate-pulse bg-slate-900/60" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          No events match your filters. Try clearing them.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard
              key={ev._id}
              event={ev}
              onBook={loggedIn ? setBookingEvent : () => (window.location.href = '/login')}
            />
          ))}
        </div>
      )}

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onBooked={refreshWithToast}
        />
      )}
    </section>
  );
}
