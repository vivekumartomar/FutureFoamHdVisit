export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}
export function invalid(path: string, message = 'Please enter a valid value.'): never {
  throw new AppError(400, 'VALIDATION_ERROR', message, { [path]: message });
}
export function notFound(): never {
  throw new AppError(404, 'NOT_FOUND', 'Record not found.');
}
