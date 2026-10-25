import { param, query, validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';
import { isValidDateKey } from '../utils/dateUtils.js';

// Place after a list of express-validator rules. Responds with HTTP 422 and
// { message: <first error>, errors: [{ field, message }] } when invalid.
export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path,
    message: error.msg,
  }));

  return next(new ApiError(422, errors[0].message, errors));
};

// Shared rule: a MongoDB ObjectId in a route parameter.
export const idParam = (name = 'id') => param(name).isMongoId().withMessage('Invalid id');

// Shared rule for endpoints that take ?from=YYYY-MM-DD&to=YYYY-MM-DD.
export const dateRangeQuery = [
  query('from')
    .optional()
    .custom((value) => isValidDateKey(value))
    .withMessage('from must be a valid date (YYYY-MM-DD)'),
  query('to')
    .optional()
    .custom((value) => isValidDateKey(value))
    .withMessage('to must be a valid date (YYYY-MM-DD)')
    .bail()
    .custom((value, { req }) => !req.query.from || value >= req.query.from)
    .withMessage('to cannot be before from'),
];