export class ApiError extends Error {
  constructor(message, status, options = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.permissionsSynced = Boolean(options.permissionsSynced);
  }
}

export function isApiError(error) {
  return error instanceof ApiError;
}
