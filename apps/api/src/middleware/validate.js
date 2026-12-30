import { ApiError } from '../utils/ApiError.js';

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    try {
      if (body) {
        const result = body.safeParse(req.body);
        if (!result.success) {
          throw ApiError.badRequest(
            'Validation failed.',
            result.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
            'VALIDATION_ERROR'
          );
        }
        req.validatedBody = result.data;
        req.body = result.data;
      }

      if (query) {
        const result = query.safeParse(req.query);
        if (!result.success) {
          throw ApiError.badRequest(
            'Invalid query parameters.',
            result.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
            'VALIDATION_ERROR'
          );
        }
        req.validatedQuery = result.data;
      }

      if (params) {
        const result = params.safeParse(req.params);
        if (!result.success) {
          throw ApiError.badRequest(
            'Invalid URL parameters.',
            result.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
            'VALIDATION_ERROR'
          );
        }
        req.validatedParams = result.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
