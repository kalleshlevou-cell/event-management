import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDateTime, isPast } from './EventCard.jsx';
import { getToken } from '../api.js';

const CATEGORY_GRADIENTS = {
  concert:    'from-pink-600/30 to-purple-900/60',
  conference: 'from-sky-600/30 to-indigo-900/60',
  sports:     'from-emerald-600/30 to-teal-900/60',
  theatre:    'from-amber-600/30 to-orange-900/60',
  festival:   'from-fuchsia-600/30 to-pink-900/60',
  other:      'from-slate-600/30 to-slate-900/60',
};

const CATEGORY_ICONS = {
  concert: '🎤', conference: '💼', sports: '⚽', theatre: '🎭', festival: '🎪', other: '📌',
};

/** Full-screen modal showing all event details with a Book button. */
export default function EventDetailModal({ event, onClose, onBook }) {
  const navigate = useNavigate();
  const loggedIn = Boolean(getToken());
  const started = isPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookable = !started && !soldOut;
  const pct = event.totalSeats > 0
    ? Math.round((event.seatsAvailable / event.totalSeats) * 100)
    : 0;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleBook = () => {
    if (!loggedIn) { navigate('/login'); return; }
    onClose();
    onBook(event);
  };

  const grad = CATEGORY_GRADIENTS[event.category] || CATEGORY_GRADIENTS.other;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Colour banner */}
        <div className={`bg-gradient-to-br ${grad} px-6 pb-5 pt-6`}>
          <div className="flex items-start justify-between">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 backdrop-blur">
              {CATEGORY_ICONS[event.category]} {event.category}
            </span>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-white/60 hover:text-white transition"
              aria-label="Close"
            >✕</button>
          </div>
          <h2 className="mt-3 text-2xl font-extrabold leading-snug text-white">{event.name}</h2>
          <p className="mt-1 text-sm text-white/70">
            <span className="font-mono text-white/50 text-xs mr-2">{event.eventCode}</span>
            📍 {event.venue}
          </p>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          {/* Date + countdown */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-0.5">Date &amp; time</p>
              <p className="text-sm font-semibold text-slate-200">🗓️ {formatDateTime(event.dateTime)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-0.5">Price</p>
              <p className="text-2xl font-extrabold text-brand-300">${Number(event.ticketPrice).toFixed(2)}</p>
              <p className="text-[11px] text-slate-500">per ticket</p>
            </div>
          </div>

          {/* Description */}
          {event.description && (
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">About</p>
              <p className="text-sm leading-relaxed text-slate-300">{event.description}</p>
            </div>
          )}

          {/* Availability bar */}
          <div>
            <div className="mb-1.5 flex justify-between text-xs text-slate-400">
              <span>{soldOut ? 'Sold out' : `${event.seatsAvailable} of ${event.totalSeats} seats available`}</span>
              <span className={pct <= 10 ? 'text-rose-400 font-bold' : ''}>{pct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${pct > 30 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-500' : 'bg-rose-500'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {pct > 0 && pct <= 10 && (
              <p className="mt-1 text-xs font-semibold text-rose-400">🔥 Almost sold out!</p>
            )}
          </div>

          {/* Action */}
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="btn-ghost flex-1">Close</button>
            <button
              className="btn-primary flex-1"
              disabled={!bookable}
              onClick={handleBook}
            >
              {started ? 'Event started' : soldOut ? 'Sold out' : loggedIn ? 'Book tickets' : 'Log in to book'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
