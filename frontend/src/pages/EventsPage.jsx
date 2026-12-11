import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getToken } from '../api';
import EventCard from '../components/EventCard.jsx';
import BookingModal from '../components/BookingModal.jsx';
import EventDetailModal from '../components/EventDetailModal.jsx';
import BackToTop from '../components/BackToTop.jsx';
import { useToast } from '../components/Toast.jsx';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'festival', 'other'];

const CATEGORY_ICONS = {
  concert: '🎤', conference: '💼', sports: '⚽', theatre: '🎭', festival: '🎪', other: '📌',
};

/** Animated shimmer skeleton for loading state. */
function Skeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="animate-pulse space-y-3 p-5">
        <div className="h-5 w-24 rounded-full bg-slate-800" />
        <div className="h-6 w-3/4 rounded-lg bg-slate-800" />
        <div className="h-4 w-1/2 rounded-lg bg-slate-800" />
        <div className="h-4 w-full rounded-lg bg-slate-800/60" />
        <div className="h-4 w-5/6 rounded-lg bg-slate-800/40" />
        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800" />
        <div className="flex gap-2 pt-1">
          <div className="h-9 flex-1 rounded-xl bg-slate-800" />
          <div className="h-9 flex-1 rounded-xl bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

/** Hero stats banner — shows live counts. */
function Hero({ total, categoryBreakdown }) {
  return (
    <div className="mb-10 overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-brand-900/40 via-slate-900 to-fuchsia-950/30 p-8 shadow-2xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Live events</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Discover &amp; Book<br />
        <span className="bg-gradient-to-r from-brand-300 via-fuchsia-300 to-pink-300 bg-clip-text text-transparent">
          Upcoming Events
        </span>
      </h1>
      <p className="mt-3 max-w-xl text-slate-400">
        Concerts, conferences, sports, theatre and more.
        Browse {total} upcoming event{total !== 1 ? 's' : ''} and secure your seats in seconds.
      </p>

      {/* Category quick-filter pills */}
      {categoryBreakdown.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {categoryBreakdown.map(({ cat, count }) => (
            <span key={cat} className="flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/60 px-3 py-1 text-xs font-medium text-slate-300 backdrop-blur">
              {CATEGORY_ICONS[cat] || '📌'} {cat}
              <span className="rounded-full bg-brand-500/20 px-1.5 py-0.5 text-[10px] font-bold text-brand-300">{count}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]); // full list for hero stats
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');

  const [bookingEvent, setBookingEvent] = useState(null);
  const [detailEvent, setDetailEvent] = useState(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const loggedIn = Boolean(getToken());
  const navigate = useNavigate();
  const toast = useToast();

  const applyPage = (data) => {
    setEvents(data.events || []);
    setPage(data.page || 1);
    setTotalPages(data.totalPages || 1);
    setTotal(data.total || 0);
  };

  const load = async (targetPage = 1) => {
    setLoading(true);
    setError('');
    try {
      // Load page and full count in parallel
      const [pageData, allData] = await Promise.all([
        api.listEvents(targetPage, 12),
        targetPage === 1 ? api.listEvents(1, 200) : Promise.resolve(null),
      ]);
      applyPage(pageData);
      if (allData) setAllEvents(allData.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const goToPage = (p) => {
    if (p < 1 || p > totalPages) return;
    load(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runSearch = async (searchPage = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.searchEvents(
        { q, category, dateFrom, dateTo, priceMin, priceMax },
        searchPage, 12
      );
      applyPage(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const searchGo = (p) => {
    if (p < 1 || p > totalPages) return;
    runSearch(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    setQ(''); setCategory(''); setDateFrom(''); setDateTo(''); setPriceMin(''); setPriceMax('');
    load();
  };

  const hasFilters = useMemo(
    () => q || category || dateFrom || dateTo || priceMin || priceMax,
    [q, category, dateFrom, dateTo, priceMin, priceMax]
  );

  const handleBook = (ev) => {
    if (!loggedIn) { navigate('/login'); return; }
    setBookingEvent(ev);
  };

  const handleBooked = (msg) => {
    toast(msg, 'success');
    setBookingEvent(null);
    load(page);
  };

  // Category breakdown for hero
  const categoryBreakdown = useMemo(() => {
    const counts = {};
    for (const ev of allEvents) counts[ev.category] = (counts[ev.category] || 0) + 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => ({ cat, count }));
  }, [allEvents]);

  return (
    <section>
      <Hero total={total} categoryBreakdown={categoryBreakdown} />

      {/* Search & filter panel */}
      <form
        className="card mb-8 grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-8"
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
          <label className="label">Min $</label>
          <input type="number" min="0" className="input" value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)} placeholder="0" />
        </div>
        <div>
          <label className="label">Max $</label>
          <input type="number" min="0" className="input" value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)} placeholder="any" />
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary w-full">Search</button>
          {hasFilters && (
            <button type="button" className="btn-ghost w-full" onClick={clearFilters}>Clear</button>
          )}
        </div>
      </form>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Result count */}
      {!loading && (
        <p className="mb-4 text-sm text-slate-500">
          {total > 0
            ? `${total} event${total !== 1 ? 's' : ''}${hasFilters ? ' matching your filters' : ''}`
            : 'No events found'}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} />)}
        </div>
      ) : events.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-semibold text-slate-300">No events found</p>
          <p className="mt-1 text-sm text-slate-500">Try adjusting your filters or clearing the search.</p>
          {hasFilters && (
            <button className="btn-ghost mt-4" onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard
              key={ev._id}
              event={ev}
              onBook={handleBook}
              onDetails={setDetailEvent}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && !loading && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
          <button className="btn-ghost" disabled={page <= 1}
            onClick={() => hasFilters ? searchGo(page - 1) : goToPage(page - 1)}>← Prev</button>
          <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-300">
            {page} / {totalPages}
          </span>
          <button className="btn-ghost" disabled={page >= totalPages}
            onClick={() => hasFilters ? searchGo(page + 1) : goToPage(page + 1)}>Next →</button>
        </nav>
      )}

      {detailEvent && (
        <EventDetailModal
          event={detailEvent}
          onClose={() => setDetailEvent(null)}
          onBook={(ev) => { setDetailEvent(null); handleBook(ev); }}
        />
      )}

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onBooked={handleBooked}
        />
      )}

      <BackToTop />
    </section>
  );
}
