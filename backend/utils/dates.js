const MS_PER_DAY = 24 * 60 * 60 * 1000;

// All rental dates are stored as midnight UTC of the chosen calendar day.
// "2025-03-10" and "2025-03-10T15:30:00Z" both become 2025-03-10T00:00:00.000Z.
function toUtcDateOnly(value) {
  if (value === undefined || value === null || value === '') return null;

  let date;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    date = new Date(Date.UTC(year, month - 1, day));
    // Reject impossible dates such as 2025-02-30.
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return null;
    }
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return null;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function todayUtc() {
  return toUtcDateOnly(new Date());
}

function addDays(date, days) {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function daysBetween(start, end) {
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
}

module.exports = { MS_PER_DAY, toUtcDateOnly, todayUtc, addDays, daysBetween };
