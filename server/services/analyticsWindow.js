import { HttpError } from '../middleware/http.js';

const dayMs = 24 * 60 * 60 * 1000;
const indiaOffset = 330 * 60 * 1000;
const calendarDay = (date) => new Date(date.getTime() + indiaOffset).toISOString().slice(0, 10);

function shiftMonths(date, months) {
  const shifted = new Date(date);
  const day = shifted.getUTCDate();
  shifted.setUTCDate(1);
  shifted.setUTCMonth(shifted.getUTCMonth() + months);
  const lastDay = new Date(shifted);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  shifted.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return shifted;
}

// Keep the same India calendar date and time where possible, clamping month ends.
export function analyticsExpiry(date) {
  return new Date(shiftMonths(new Date(date.getTime() + indiaOffset), 3).getTime() - indiaOffset);
}

export function parseIndiaDate(value) {
  if (value === undefined) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00+05:30`);
    if (!Number.isNaN(date.getTime()) && calendarDay(date) === value) return date;
  }
  throw new HttpError(400, 'Use a valid calendar date.');
}

export function analyticsWindow({ from, to, days = 30 } = {}, now = new Date()) {
  const today = parseIndiaDate(calendarDay(now));
  const min = shiftMonths(new Date(today.getTime() + indiaOffset), -3);
  const minDate = min.toISOString().slice(0, 10);
  const earliest = parseIndiaDate(minDate);
  const start = parseIndiaDate(from) || (to === undefined
    ? new Date(Math.max(earliest.getTime(), today.getTime() - (days - 1) * dayMs))
    : earliest);
  const end = parseIndiaDate(to) || today;
  if (start > end) throw new HttpError(400, 'The end date must be on or after the start date.');
  if (start < earliest || end > today) throw new HttpError(400, 'Choose dates within the last three months.');
  return {
    from: calendarDay(start),
    to: calendarDay(end),
    minDate,
    maxDate: calendarDay(today),
    days: Math.round((end - start) / dayMs) + 1,
    since: start,
    until: new Date(Math.min(end.getTime() + dayMs, now.getTime())),
    now,
  };
}
