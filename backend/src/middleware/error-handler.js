export function notFoundHandler(req, res, next) {
  const error = new Error(`Rute ${req.method} ${req.originalUrl} tidak ditemukan.`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const status = Number.isInteger(error.status) ? error.status : 500;
  const message = status >= 500 ? 'Terjadi kesalahan pada server.' : error.message;
  if (status >= 500) console.error(error);

  res.status(status).json({
    success: false,
    error: { message },
  });
}
