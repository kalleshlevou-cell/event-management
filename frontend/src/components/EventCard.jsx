import React from 'react';
import Countdown from './Countdown.jsx';

const CATEGORY_STYLES = {
  concert:    'bg-pink-500/15 text-pink-300 border border-pink-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  sports:     'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  theatre:    'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  festival:   'bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30',
  other:      'bg-slate-500/15 text-slate-300 border border-slate-500/30',
};

const CATEGORY_ICONS = {
  concert: '🎤', conference: '💼', sports: '⚽', theatre: '🎭', festival: '🎪', other: '📌',
};

export function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function isPast(iso) {
  return new Date(iso).getTime() <= Date.now();
}

/** Card for one event — click anywhere on the card body to open details. */
export default function EventCard({ event, onBook, onDetails }) {
  const started = isPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookable = !started && !soldOut;
  const pct = event.totalSeats > 0
    ? Math.round((event.seatsAvailable / event.totalSeats) * 100)
    : 0;

  return (
    <article className="card group flex flex-col gap-3 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/60 hover:shadow-brand-500/10">
      {/* Clickable top section → opens detail modal */}
      <div
        className="flex cursor-pointer items-start justify-between gap-3"
        onClick={() => onDetails?.(event)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onDetails?.(event)}
        aria-label={`View details for ${event.name}`}
      >
        <div className="flex-1 min-w-0">
          <span className={`badge ${CATEGORY_STYLES[event.category] || CATEGORY_STYLES.other}`}>
            {CATEGORY_ICONS[event.category] || '📌'} {event.category}
          </span>
          <h3 className="mt-2 truncate text-lg font-bold leading-snug text-white group-hover:text-brand-200 transition">
            {event.name}
          </h3>
          <p className="mt-0.5 truncate text-sm text-slate-400">📍 {event.venue}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xl font-extrabold text-brand-300">
            ${Number(event.ticketPrice).toFixed(2)}
          </p>
          <p className="text-[11px] uppercase tracking-wide text-slate-500">per ticket</p>
        </div>
      </div>

      {event.description && (
        <p
          className="line-clamp-2 cursor-pointer text-sm text-slate-400 hover:text-slate-300 transition"
          onClick={() => onDetails?.(event)}
        >
          {event.description}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-300">🗓️ {formatDateTime(event.dateTime)}</p>
        {!started && <Countdown dateTime={event.dateTime} />}
      </div>

      {/* Seat availability bar */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
          <span>{soldOut ? 'Sold out' : `${event.seatsAvailable} / ${event.totalSeats} seats`}</span>
          <span className={pct <= 10 && pct > 0 ? 'font-bold text-rose-400' : ''}>{pct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all ${pct > 30 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-500' : 'bg-rose-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {pct > 0 && pct <= 10 && (
          <p className="mt-1 text-[11px] font-semibold text-rose-400">🔥 Almost sold out!</p>
        )}
      </div>

      {/* Action row */}
      <div className="mt-auto flex items-center gap-2">
        <button
          className="btn-ghost flex-1 text-xs"
          onClick={() => onDetails?.(event)}
        >
          Details
        </button>
        <button
          className="btn-primary flex-1"
          disabled={!bookable}
          onClick={() => onBook(event)}
        >
          {started ? 'Unavailable' : soldOut ? 'Sold out' : 'Book tickets'}
        </button>
      </div>
    </article>
  );
}
