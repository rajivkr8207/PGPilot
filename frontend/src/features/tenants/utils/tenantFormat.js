export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export const formatDate = (date) => {
  if (!date) return '—';
  const value = new Date(date);
  return Number.isNaN(value.getTime())
    ? '—'
    : value.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const titleCase = (value) =>
  String(value || '')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
