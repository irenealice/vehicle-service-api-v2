const { randomUUID } = require('crypto');

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const newId = (prefix) => `${prefix}-${randomUUID().slice(0, 8)}`;

function requireText(body = {}, ...fields) {
  const bad = fields.filter((f) => typeof body[f] !== 'string' || !body[f].trim());
  if (bad.length) throw new ApiError(400, `Required text field(s): ${bad.join(', ')}`);
  return Object.fromEntries(fields.map((f) => [f, body[f].trim()]));
}

function requireAmount(value, field) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ApiError(400, `${field} must be a number that is zero or more`);
  }
  return value;
}

function requireDate(value, field) {
  const valid = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
  if (!valid) throw new ApiError(400, `${field} must be a valid date (YYYY-MM-DD)`);
  return value;
}

function findById(list, key, id) {
  const item = list.find((x) => x[key] === id);
  if (!item) throw new ApiError(404, `${key} '${id}' not found`);
  return item;
}

module.exports = { ApiError, newId, requireText, requireAmount, requireDate, findById };
