// An error we throw on purpose. The message is written for the user.
export class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message = 'Kërkesa nuk është e vlefshme.') =>
  new AppError(400, message, 'BAD_REQUEST');

export const unauthorized = (message = 'Duhet të zgjidhni një përdorues.') =>
  new AppError(401, message, 'UNAUTHORIZED');

export const forbidden = (message = 'Nuk keni të drejtë ta bëni këtë veprim.') =>
  new AppError(403, message, 'FORBIDDEN');

export const notFound = (message = 'Nuk u gjet.') =>
  new AppError(404, message, 'NOT_FOUND');
