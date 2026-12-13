import { AppError, notFound } from '../errors.js';

// Anything that didn't match a route
export function unknownRoute(req, res, next) {
  next(notFound('Ky adres nuk ekziston.'));
}

// Last in the chain. Whatever happens, the client gets our JSON shape
// and never a stack trace or a database message.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    const body = { success: false, message: err.message, code: err.code };
    if (err.errors) body.errors = err.errors;
    return res.status(err.status).json(body);
  }

  // errors thrown by express.json()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Trupi i kërkesës nuk është JSON i vlefshëm.',
      code: 'INVALID_JSON',
    });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Kërkesa është shumë e madhe.',
      code: 'PAYLOAD_TOO_LARGE',
    });
  }
  if (err.status >= 400 && err.status < 500 && err.expose) {
    return res.status(400).json({
      success: false,
      message: 'Kërkesa nuk është e vlefshme.',
      code: 'BAD_REQUEST',
    });
  }

  console.error(err);
  res.status(500).json({
    success: false,
    message: 'Ndodhi një gabim i papritur. Provoni përsëri më vonë.',
    code: 'SERVER_ERROR',
  });
}
