// Escapes user input before it is used inside a RegExp (prevents ReDoS / regex injection).
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Reads ?page and ?limit safely.
function getPagination(query, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

function buildPagination(page, limit, total) {
  return { page, limit, total, pages: Math.ceil(total / limit) || 1 };
}

// Turns ?sort=-pricePerDay,name into { pricePerDay: -1, name: 1 } using a whitelist.
function getSort(sortParam, allowedFields, defaultSort = { createdAt: -1 }) {
  if (!sortParam || typeof sortParam !== 'string') return defaultSort;

  const sort = {};
  sortParam.split(',').forEach((part) => {
    const trimmed = part.trim();
    const direction = trimmed.startsWith('-') ? -1 : 1;
    const field = trimmed.replace(/^[-+]/, '');
    if (allowedFields.includes(field)) sort[field] = direction;
  });

  return Object.keys(sort).length > 0 ? sort : defaultSort;
}

module.exports = { escapeRegex, getPagination, buildPagination, getSort };
