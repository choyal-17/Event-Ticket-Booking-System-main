/**
 * Custom application error carrying an HTTP status code and user-facing detail message.
 */
class AppError extends Error {
  constructor(statusCode, detail) {
    super(detail);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.detail = detail;
  }
}

module.exports = { AppError };
