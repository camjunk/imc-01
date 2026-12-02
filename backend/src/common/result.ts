export interface Result<T> {
  code: number;
  message: string;
  data: T;
  traceId: string;
}

export function successResult<T>(data: T, message = 'success'): Result<T> {
  return {
    code: 0,
    message,
    data,
    traceId: crypto.randomUUID(),
  };
}
