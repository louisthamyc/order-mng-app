import { isAxiosError } from "axios";

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (data && typeof data === "object") {
      const body = data as Record<string, unknown>;
      for (const key of ["message", "error", "detail"]) {
        const value = body[key];
        if (typeof value === "string" && value.trim()) return value.trim();
      }
    }
  }

  if (error instanceof Error && error.message.trim()) return error.message.trim();
  return fallback;
}
