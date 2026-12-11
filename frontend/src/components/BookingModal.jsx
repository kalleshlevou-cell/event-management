import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { formatDateTime } from './EventCard.jsx';

/** Modal that collects the ticket count and submits the booking. */
export default function BookingModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const n = Number(tickets);
    if (!Number.isInteger(n) || n < 1) {
      setError('Tickets must be a whole number of at least 1.');
      return;
    }
    if (n > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats remain.`);
      return;
    }
    setBusy(true);
    try {
      await api.bookTickets(event._id, n);
      onBooked(`Booked ${n} ticket${n > 1 ? 's' : ''} for ${event.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const total = (Number(event.ticketPrice) * (Number(tickets) || 0)).toFixed(2);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">{event.name}</h2>
            <p className="text-sm text-slate-400">{formatDateTime(event.dateTime)} · {event.venue}</p>
          </div>
          <button onClick={onClose} className="rounded-lg px-2 text-xl text-slate-400 hover:text-white">✕</button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Number of tickets</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-ghost h-10 w-10 text-lg"
                onClick={() => setTickets((t) => Math.max(1, Number(t) - 1))}
              >−</button>
              <input
                type="number"
                min="1"
                max={event.seatsAvailable}
                value={tickets}
                onChange={(e) => setTickets(e.target.value)}
                className="input text-center"
              />
              <button
                type="button"
                className="btn-ghost h-10 w-10 text-lg"
                onClick={() => setTickets((t) => Math.min(event.seatsAvailable, Number(t) + 1))}
              >+</button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {event.seatsAvailable} seat{event.seatsAvailable === 1 ? '' : 's'} available · ${Number(event.ticketPrice).toFixed(2)} each
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3">
            <span className="text-sm text-slate-400">Total</span>
            <span className="text-lg font-extrabold text-brand-300">${total}</span>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">{error}</p>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary flex-1">
              {busy ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
