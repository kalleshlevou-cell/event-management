import React from 'react';

const CATEGORY_STYLES = {
  concert: 'bg-pink-500/15 text-pink-300 border border-pink-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  festival: 'bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30',
  other: 'bg-slate-500/15 text-slate-300 border border-slate-500/30',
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

/** Card for one event with a contextual Book button. */
export default function EventCard({ event, onBook }) {
  const started = isPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookable = !started && !soldOut;
  const pct = event.totalSeats > 0 ? Math.round((event.seatsAvailable / event.totalSeats) * 100) : 0;

  return (
    <article className="card group flex flex-col gap-4 p-5 transition hover:-translate-y-1 hover:border-brand-500/50">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className={`badge ${CATEGORY_STYLES[event.category] || CATEGORY_STYLES.other}`}>
            {CATEGORY_ICONS[event.category] || '📌'} {event.category}
          </span>
          <h3 className="mt-2 text-lg font-bold leading-snug text-white">{event.name}</h3>
          <p className="mt-0.5 text-sm text-slate-400">📍 {event.venue}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold text-brand-300">
            ${Number(event.ticketPrice).toFixed(2)}
          </p>
          <p className="text-[11px] uppercase tracking-wide text-slate-500">per ticket</p>
        </div>
      </div>

      {event.description && (
        <p className="line-clamp-2 text-sm text-slate-400">{event.description}</p>
      )}

      <p className="text-sm font-medium text-slate-300">🗓️ {formatDateTime(event.dateTime)}</p>

      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
          <span>
            {soldOut ? 'Sold out' : `${event.seatsAvailable} of ${event.totalSeats} seats available`}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full ${pct > 30 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-500' : 'bg-rose-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="mt-auto flex items-center gap-2">
        {started ? (
          <span className="badge bg-slate-700/60 text-slate-300">Event already started</span>
        ) : soldOut ? (
          <span className="badge bg-rose-500/20 text-rose-300">Sold out</span>
        ) : null}
        <button
          className="btn-primary ml-auto"
          disabled={!bookable}
          onClick={() => onBook(event)}
        >
          {soldOut && !started ? 'Sold out' : started ? 'Unavailable' : 'Book tickets'}
        </button>
      </div>
    </article>
  );
}
