import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { formatDateTime, isPast } from '../components/EventCard.jsx';
import { useToast } from '../components/Toast.jsx';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'festival', 'other'];

const EMPTY_FORM = {
  eventCode: '', name: '', venue: '', category: 'concert',
  dateTime: '', ticketPrice: '', seatsAvailable: '', description: '',
};

/** Admin console: analytics, plus create, update, delete events and add seats. */
export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [seatsFor, setSeatsFor] = useState({ id: '', seats: '' });
  const [error, setError] = useState('');
  const toast = useToast();

  const load = async () => {
    try {
      const [ev, st] = await Promise.all([api.listEvents(1, 100), api.adminStats()]);
      setEvents(ev.events || []);
      setStats(st);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { load(); }, []);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const setField = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const startCreate = () => {
    setEditingId('');
    setForm(EMPTY_FORM);
  };

  const startEdit = (ev) => {
    setEditingId(ev._id);
    const local = new Date(new Date(ev.dateTime).getTime() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTime: local,
      ticketPrice: String(ev.ticketPrice),
      seatsAvailable: String(ev.seatsAvailable),
      description: ev.description || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : undefined,
      ticketPrice: Number(form.ticketPrice),
      description: form.description.trim(),
    };
    try {
      if (editingId) {
        await api.updateEvent(editingId, payload);
        toast('Event updated.', 'success');
      } else {
        await api.createEvent({ ...payload, seatsAvailable: Number(form.seatsAvailable) });
        toast('Event created.', 'success');
      }
      setForm(EMPTY_FORM);
      setEditingId('');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id, name) => {
    setError('');
    try {
      await api.deleteEvent(id);
      toast(`Deleted "${name}".`, 'success');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addSeats = async (id) => {
    setError('');
    const n = Number(seatsFor.seats);
    if (!Number.isInteger(n) || n < 1) {
      setError('Seats must be a whole number of at least 1.');
      return;
    }
    try {
      await api.addSeats(id, n);
      setSeatsFor({ id: '', seats: '' });
      toast(`${n} seats added.`, 'success');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const sorted = useMemo(
    () => [...events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime)),
    [events]
  );

  return (
    <section>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Admin console</h1>
        <p className="mt-1 text-sm text-slate-400">Create events, edit details, add seats and remove listings.</p>
      </div>

      {notice && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">✓ {notice}</div>
      )}
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</div>
      )}

      {/* Analytics overview */}
      {stats && (
        <div className="mb-10">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {[
              { label: 'Upcoming events', value: stats.totals.upcomingEvents },
              { label: 'Confirmed bookings', value: stats.totals.confirmedBookings },
              { label: 'Tickets sold', value: stats.totals.ticketsSold },
              { label: 'Revenue', value: `$${Number(stats.totals.revenue).toFixed(2)}` },
              { label: 'Registered users', value: stats.totals.totalUsers },
            ].map((card) => (
              <div key={card.label} className="card p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
                <p className="mt-1 text-2xl font-extrabold text-white">{card.value}</p>
              </div>
            ))}
          </div>
          {stats.topEvents?.length > 0 && (
            <div className="card mt-4 overflow-hidden">
              <h3 className="border-b border-slate-800 px-5 py-3 text-sm font-bold text-white">Top selling events</h3>
              <ul className="divide-y divide-slate-800/70">
                {stats.topEvents.map((t, i) => (
                  <li key={t.eventId} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                    <span className="flex items-center gap-3">
                      <span className="grid h-6 w-6 place-items-center rounded-lg bg-brand-500/20 text-xs font-bold text-brand-200">{i + 1}</span>
                      <span className="font-semibold text-slate-200">{t.name}</span>
                      <span className="font-mono text-xs text-slate-500">{t.eventCode}</span>
                    </span>
                    <span className="flex items-center gap-6 text-slate-400">
                      <span>{t.ticketsSold} tickets</span>
                      <span className="font-bold text-brand-300">${Number(t.revenue).toFixed(2)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Create / edit form */}
      <form className="card mb-10 p-6" onSubmit={submit}>
        <h2 className="mb-4 text-lg font-bold text-white">
          {editingId ? '✏️ Edit event' : '➕ Add a new event'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Event code</label>
            <input required className="input font-mono uppercase" value={form.eventCode}
              onChange={setField('eventCode')} placeholder="EVT-CON-06" />
          </div>
          <div className="lg:col-span-2">
            <label className="label">Name</label>
            <input required className="input" value={form.name} onChange={setField('name')} placeholder="Event name" />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={setField('category')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="label">Venue</label>
            <input required className="input" value={form.venue} onChange={setField('venue')} placeholder="Venue" />
          </div>
          <div>
            <label className="label">Date &amp; time</label>
            <input required type="datetime-local" className="input" value={form.dateTime} onChange={setField('dateTime')} />
          </div>
          <div>
            <label className="label">Ticket price ($)</label>
            <input required type="number" min="0" step="0.01" className="input" value={form.ticketPrice}
              onChange={setField('ticketPrice')} placeholder="100" />
          </div>
          {!editingId && (
            <div>
              <label className="label">Seats available</label>
              <input required type="number" min="1" step="1" className="input" value={form.seatsAvailable}
                onChange={setField('seatsAvailable')} placeholder="200" />
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="label">Description</label>
            <textarea rows={2} className="input" value={form.description} onChange={setField('description')}
              placeholder="Optional short description" />
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          <button type="submit" className="btn-primary">{editingId ? 'Save changes' : 'Create event'}</button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(''); setForm(EMPTY_FORM); }}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {/* Manageable list of upcoming events */}
      <h2 className="mb-4 text-lg font-bold text-white">Manage upcoming events ({sorted.length})</h2>
      <div className="space-y-4">
        {sorted.length === 0 && (
          <div className="card p-8 text-center text-slate-400">No upcoming events. Create one above.</div>
        )}
        {sorted.map((ev) => (
          <article key={ev._id} className="card flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge bg-brand-500/15 text-brand-200 border border-brand-500/30">{ev.category}</span>
                <span className="font-mono text-xs text-slate-500">{ev.eventCode}</span>
                {isPast(ev.dateTime) && <span className="badge bg-slate-700/60 text-slate-300">past</span>}
              </div>
              <h3 className="mt-1 text-lg font-bold text-white">{ev.name}</h3>
              <p className="text-sm text-slate-400">📍 {ev.venue} · 🗓️ {formatDateTime(ev.dateTime)}</p>
              <p className="mt-1 text-sm text-slate-400">
                ${Number(ev.ticketPrice).toFixed(2)} · {ev.seatsAvailable}/{ev.totalSeats} seats available
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number" min="1" step="1" placeholder="Seats"
                className="input w-24"
                value={seatsFor.id === ev._id ? seatsFor.seats : ''}
                onFocus={() => setSeatsFor({ id: ev._id, seats: seatsFor.id === ev._id ? seatsFor.seats : '' })}
                onChange={(e) => setSeatsFor({ id: ev._id, seats: e.target.value })}
              />
              <button className="btn-ghost" onClick={() => addSeats(ev._id)}>➕ Add seats</button>
              <button className="btn-ghost" onClick={() => startEdit(ev)}>✏️ Edit</button>
              <button className="btn-danger" onClick={() => remove(ev._id, ev.name)}>🗑 Delete</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
