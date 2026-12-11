import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { formatDateTime, isPast } from '../components/EventCard.jsx';

/** Lists the logged-in user's bookings with cancellation where allowed. */
export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const data = await api.myBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { load(); }, []);

  const cancel = async (id, name) => {
    setBusyId(id);
    setError('');
    try {
      await api.cancelBooking(id);
      setNotice(`Booking for "${name}" cancelled and seats returned.`);
      setTimeout(() => setNotice(''), 3500);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <section>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">My bookings</h1>
        <p className="mt-1 text-sm text-slate-400">Your ticket reservations and their status.</p>
      </div>

      {notice && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">✓ {notice}</div>
      )}
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</div>
      )}

      {bookings.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          You have no bookings yet. Head to the events page to book your first tickets.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const ev = b.event || {};
            const confirmed = b.status === 'confirmed';
            const cancellable = confirmed && ev.dateTime && !isPast(ev.dateTime);
            return (
              <article key={b._id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-white">{ev.name || 'Event removed'}</h3>
                    <span className={`badge ${confirmed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                      {b.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-400">
                    📍 {ev.venue || '—'} · 🗓️ {ev.dateTime ? formatDateTime(ev.dateTime) : '—'}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Code <span className="font-mono text-slate-300">{ev.eventCode || '—'}</span> · Booked on {formatDateTime(b.bookedAt || b.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-300">{b.tickets} ticket{b.tickets > 1 ? 's' : ''}</p>
                    <p className="text-lg font-extrabold text-brand-300">${Number(b.totalPrice).toFixed(2)}</p>
                  </div>
                  {cancellable && (
                    <button className="btn-danger" disabled={busyId === b._id}
                      onClick={() => cancel(b._id, ev.name)}>
                      {busyId === b._id ? 'Cancelling…' : 'Cancel booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
