export type ServerStatus = 'checking' | 'connected' | 'disconnected';

type CheckOptions = {
  timeoutMs?: number;
  fetchFn?: typeof fetch;
};

export async function checkServerHealth(
  apiUrl: string | undefined,
  { timeoutMs = 10_000, fetchFn = fetch }: CheckOptions = {},
): Promise<'connected' | 'disconnected'> {
  if (!apiUrl) return 'disconnected';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(`${apiUrl}/api/health`, {
      signal: controller.signal,
    });
    if (!response.ok) return 'disconnected';

    const body: unknown = await response.json();
    return isHealthy(body) ? 'connected' : 'disconnected';
  } catch {
    return 'disconnected';
  } finally {
    clearTimeout(timer);
  }
}

function isHealthy(body: unknown): boolean {
  return (
    typeof body === 'object' &&
    body !== null &&
    (body as { status?: unknown }).status === 'ok'
  );
}
