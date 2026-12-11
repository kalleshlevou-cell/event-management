import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatDateTime, isPast } from '../components/EventCard.jsx';
import { useToast } from '../components/Toast.jsx';

const CATEGORY_BORDER = {
  concert: 'border-l-pink-500',
  conference: 'border-l-sky-500',
  sports: 'border-l-emerald-500',
  theatre: 'border-l-amber-500',
  festival: 'border-l-fuchsia-500',
  other: 'border-l-slate-500',
};

/** Stat summary card */
function StatCard({ label, value, sub, color }) {
  return (
    <div className="card p-4">
      <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
      <p className="text-xs font-semibold text-slate-400 mt-0.5">{label}</p>
      {sub && <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [filter, setFilter] = useState('all'); // all | confirmed | cancelled
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.myBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const cancel = async (id, name) => {
    setBusyId(id);
    try {
      await api.cancelBooking(id);
      toast(`Booking for "${name}" cancelled. Seats returned.`, 'success');
      await load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  // Stats
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const cancelled = bookings.filter((b) => b.status === 'cancelled');
  const totalSpent = confirmed.reduce((s, b) => s + b.totalPrice, 0);
  const totalTickets = confirmed.reduce((s, b) => s + b.tickets, 0);

  const visible = bookings.filter((b) => filter === 'all' || b.status === filter);

  if (loading) {
    return (
      <section>
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-white">My bookings</h1>
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-slate-900/60" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">My bookings</h1>
        <p className="mt-1 text-sm text-slate-400">Your ticket reservations and their current status.</p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</div>
      )}

      {/* Stats row */}
      {bookings.length > 0 && (
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total bookings" value={bookings.length} color="text-white" />
          <StatCard label="Confirmed" value={confirmed.length} color="text-emerald-400" />
          <StatCard label="Tickets held" value={totalTickets} color="text-brand-300" />
          <StatCard label="Total spent" value={`$${totalSpent.toFixed(2)}`} color="text-fuchsia-300" />
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">🎟️</p>
          <p className="font-semibold text-slate-300">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">Head to the events page to book your first tickets.</p>
          <Link to="/" className="btn-primary mt-5 inline-flex">Browse events</Link>
        </div>
      ) : (
        <>
          {/* Filter tabs */}
          <div className="mb-5 flex gap-2">
            {[
              { key: 'all', label: `All (${bookings.length})` },
              { key: 'confirmed', label: `Confirmed (${confirmed.length})` },
              { key: 'cancelled', label: `Cancelled (${cancelled.length})` },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  filter === key
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30'
                    : 'border border-slate-700 bg-slate-900/60 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {visible.map((b) => {
              const ev = b.event || {};
              const isConfirmed = b.status === 'confirmed';
              const cancellable = isConfirmed && ev.dateTime && !isPast(ev.dateTime);
              const borderColor = CATEGORY_BORDER[ev.category] || CATEGORY_BORDER.other;

              return (
                <article
                  key={b._id}
                  className={`card flex flex-col gap-4 border-l-4 p-5 sm:flex-row sm:items-center sm:justify-between ${borderColor}`}
                >
                  <div className="flex-1 min-w-0">
                    {/* Event name + status */}
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-white truncate">{ev.name || 'Event removed'}</h3>
                      <span className={`badge ${isConfirmed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                        {b.status}
                      </span>
                    </div>

                    {/* Meta */}
                    <p className="mt-1 text-sm text-slate-400">
                      📍 {ev.venue || '—'} &nbsp;·&nbsp; 🗓️ {ev.dateTime ? formatDateTime(ev.dateTime) : '—'}
                    </p>

                    {/* Booking reference */}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>
                        Ref: <span className="font-mono text-slate-300 select-all">{String(b._id).slice(-8).toUpperCase()}</span>
                      </span>
                      <span>Booked {formatDateTime(b.bookedAt || b.createdAt)}</span>
                      {b.cancelledAt && <span>Cancelled {formatDateTime(b.cancelledAt)}</span>}
                    </div>
                  </div>

                  {/* Price + action */}
                  <div className="flex shrink-0 items-center gap-5">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">{b.tickets} ticket{b.tickets > 1 ? 's' : ''}</p>
                      <p className="text-xl font-extrabold text-brand-300">${Number(b.totalPrice).toFixed(2)}</p>
                    </div>
                    {cancellable && (
                      <button
                        className="btn-danger"
                        disabled={busyId === b._id}
                        onClick={() => cancel(b._id, ev.name)}
                      >
                        {busyId === b._id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
