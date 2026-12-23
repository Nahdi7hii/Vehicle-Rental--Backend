export const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value) || 0);

// Rental dates are stored as UTC midnight, so always display them in UTC.
export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '-';

// YYYY-MM-DD in UTC (matches how the backend interprets dates).
export const isoDate = (offsetDays = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

export const daysBetween = (start, end) => {
  if (!start || !end) return 0;
  return Math.round((new Date(end) - new Date(start)) / 86400000);
};

// Extracts a readable message from an Axios error.
export const getErrorMessage = (error) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?';
  return error?.message || 'Something went wrong';
};

export const capitalize = (text = '') => text.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
