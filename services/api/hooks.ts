import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  QueryKey,
  UseMutationOptions,
  UseQueryOptions,
} from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import { apiClient } from "./client";

type ApiQueryContext = { signal: AbortSignal; api: AxiosInstance };
type ApiQueryOptions<TData, TQueryKey extends QueryKey> = Omit<
  UseQueryOptions<TData, Error, TData, TQueryKey>,
  "queryFn"
> & {
  queryKey: TQueryKey;
  queryFn: (context: ApiQueryContext) => Promise<TData>;
};

export function useApiQuery<TData, TQueryKey extends QueryKey>({
  queryKey,
  queryFn,
  ...options
}: ApiQueryOptions<TData, TQueryKey>) {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => queryFn({ signal, api: apiClient }),
    ...options,
  });
}

type ApiMutationOptions<TData, TVariables> = Omit<
  UseMutationOptions<TData, Error, TVariables>,
  "mutationFn" | "onSuccess"
> & {
  mutationFn: (variables: TVariables, api: AxiosInstance) => Promise<TData>;
  invalidateKeys?: QueryKey[];
  onSuccess?: UseMutationOptions<TData, Error, TVariables>["onSuccess"];
};

export function useApiMutation<TData, TVariables = void>({
  mutationFn,
  invalidateKeys = [],
  onSuccess,
  ...options
}: ApiMutationOptions<TData, TVariables>) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (variables) => mutationFn(variables, apiClient),
    ...options,
    onSuccess: async (data, variables, onMutateResult, context) => {
      await Promise.all(
        invalidateKeys.map((queryKey) => client.invalidateQueries({ queryKey })),
      );
      await onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}
