import { apiClient } from "./api/client";
import { useApiQuery } from "./api/hooks";
import type { AxiosInstance } from "axios";

export type Worker = {
  id: string;
  name: string;
  phone_number?: string;
  role?: string;
};
type WorkersResponse = Worker[] | { workers: Worker[] };

export const usersApi = {
  async listWorkers(
    api: AxiosInstance = apiClient,
    signal?: AbortSignal,
  ): Promise<Worker[]> {
    const response = await api.get<WorkersResponse>("/users/workers", {
      signal,
    });
    return Array.isArray(response.data)
      ? response.data
      : response.data.workers;
  },
};

export function useWorkers() {
  return useApiQuery<Worker[], readonly ["users", "workers"]>({
    queryKey: ["users", "workers"] as const,
    queryFn: ({ api, signal }) => usersApi.listWorkers(api, signal),
  });
}
