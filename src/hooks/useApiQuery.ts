import { useQuery, useMutation, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import { toast } from "sonner";

// ── API offline state with debounce ──────────────────────────────────
// We only flip the "offline" flag to TRUE after 2 failed calls in a row
// so navigation between pages doesn't flash the banner on every mount.
let _apiOffline = false;
let _failCount  = 0;
let _debounceTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

export function isApiOffline() { return _apiOffline; }

function setApiOffline(v: boolean) {
  if (_apiOffline !== v) {
    _apiOffline = v;
    _failCount  = 0;
    listeners.forEach(fn => fn());
  }
}

function onApiFailure() {
  _failCount++;
  // Only show banner after 2 consecutive failures (avoids flash on page load)
  if (_failCount >= 2 && !_apiOffline) {
    if (_debounceTimer) clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(() => setApiOffline(true), 800);
  }
}

function onApiSuccess() {
  _failCount = 0;
  if (_debounceTimer) { clearTimeout(_debounceTimer); _debounceTimer = null; }
  setApiOffline(false);
}

export function onApiStatusChange(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

// ── useApiQuery ───────────────────────────────────────────────────────
export function useApiQuery<TData>(
  key: string[],
  apiFn: () => Promise<TData>,
  fallbackData: TData,
  options?: Omit<UseQueryOptions<TData, Error, TData>, "queryKey" | "queryFn">
) {
  return useQuery<TData, Error, TData>({
    queryKey: key,
    queryFn: async () => {
      try {
        const data = await apiFn();
        onApiSuccess();
        return data;
      } catch {
        onApiFailure();
        return fallbackData;
      }
    },
    staleTime: 30_000,
    retry: 1,
    ...options,
  });
}

// ── useApiMutation ────────────────────────────────────────────────────
export function useApiMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: {
    onSuccess?: (data: TData) => void;
    invalidateKeys?: string[][];
    successMessage?: string;
    errorMessage?: string;
  }
) {
  const queryClient = useQueryClient();

  return useMutation<TData, Error, TVariables>({
    mutationFn,
    onSuccess: (data) => {
      onApiSuccess();
      if (options?.successMessage) toast.success(options.successMessage);
      if (options?.invalidateKeys) {
        options.invalidateKeys.forEach(key => queryClient.invalidateQueries({ queryKey: key }));
      }
      options?.onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(options?.errorMessage || error.message);
    },
  });
}
