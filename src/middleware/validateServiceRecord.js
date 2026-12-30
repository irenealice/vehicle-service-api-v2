const AppError = require('../utils/AppError');

const STATUSES = ['Pending', 'In Progress', 'Completed'];
const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isCost = (v) => Number.isFinite(v) && v >= 0;

const rules = {
  workDescription: [isText, 'workDescription must be a non-empty string'],
  partsCost: [isCost, 'partsCost must be a non-negative number'],
  labourCost: [isCost, 'labourCost must be a non-negative number'],
  status: [(v) => STATUSES.includes(v), `status must be one of: ${STATUSES.join(', ')}`],
};

exports.validateCreate = (req, res, next) => {
  const body = req.body || {};
  const errors = [];
  if (!isText(body.bookingId)) errors.push('bookingId is required');
  for (const [field, [isValid, message]] of Object.entries(rules)) {
    if (field === 'status' && body.status === undefined) continue;
    if (!isValid(body[field])) errors.push(message);
  }
  next(errors.length ? new AppError(400, errors.join('; ')) : undefined);
};

exports.validateUpdate = (req, res, next) => {
  const entries = Object.entries(req.body || {});
  const errors = entries.length ? [] : ['Provide at least one field to update'];
  for (const [field, value] of entries) {
    if (!Object.hasOwn(rules, field)) errors.push(`${field} cannot be updated`);
    else if (!rules[field][0](value)) errors.push(rules[field][1]);
  }
  next(errors.length ? new AppError(400, errors.join('; ')) : undefined);
};
