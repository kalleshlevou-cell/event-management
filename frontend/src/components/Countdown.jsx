import React, { useEffect, useState } from 'react';

/** Live countdown to an event. Updates every second. */
export default function Countdown({ dateTime }) {
  const calc = () => {
    const diff = new Date(dateTime).getTime() - Date.now();
    if (diff <= 0) return null;
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return { d, h, m, s, diff };
  };

  const [remaining, setRemaining] = useState(calc);

  useEffect(() => {
    const id = setInterval(() => setRemaining(calc()), 1000);
    return () => clearInterval(id);
  }, [dateTime]);

  if (!remaining) return null;

  const { d, h, m, s } = remaining;

  if (d > 30) return null; // don't show for far-future events — not useful

  const urgent = d === 0 && h < 3;

  return (
    <div className={`flex items-center gap-1 text-[11px] font-semibold tabular-nums ${urgent ? 'text-rose-400' : 'text-brand-300'}`}>
      ⏳{' '}
      {d > 0 && <span>{d}d </span>}
      {(d > 0 || h > 0) && <span>{h}h </span>}
      <span>{m}m </span>
      {d === 0 && <span>{s}s</span>}
      <span className="ml-0.5 font-normal text-slate-500">left</span>
    </div>
  );
}
