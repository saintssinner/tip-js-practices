export class ApiError extends Error {
  constructor(message, { kind, status = null, code = null, details = null, cause } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function createApiClient({ baseUrl, timeoutMs = 8000 }) {
  const root = baseUrl.replace(/\/+$/, '');

  function buildUrl(path, query) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === '') continue;
      params.set(name, String(value));
    }
    const search = params.toString();
    return `${root}${path}${search ? `?${search}` : ''}`;
  }

  async function requestJson(path, options = {}) {
    const { method = 'GET', query, body, signal, timeoutMs: ownTimeout = timeoutMs } = options;
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, ownTimeout);
    const onAbort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    else signal?.addEventListener('abort', onAbort, { once: true });

    const invalid = (message, cause) => new ApiError(message, { kind: 'invalid-response', cause });

    try {
      const headers = { Accept: 'application/json' };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(buildUrl(path, query), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });

      if (response.status === 204) return null;

      const text = await response.text();
      const isJson = /^application\/json\b/i.test(response.headers.get('content-type') ?? '');
      let payload = null;
      if (text && isJson) {
        try {
          payload = JSON.parse(text);
        } catch (cause) {
          if (response.ok) throw invalid('Сервер вернул повреждённый JSON.', cause);
        }
      }

      if (!response.ok) {
        const serverError = payload?.error;
        throw new ApiError(serverError?.message ?? `Сервер ответил статусом ${response.status}.`, {
          kind: 'http',
          status: response.status,
          code: serverError?.code ?? null,
          details: serverError?.details ?? null,
        });
      }
      if (!isJson || payload === null) throw invalid('Сервер вернул ответ не в формате JSON.');
      return payload;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (signal?.aborted) throw new ApiError('Запрос отменён.', { kind: 'aborted', cause: error });
      if (timedOut) throw new ApiError('Сервер не ответил за отведённое время.', { kind: 'timeout', cause: error });
      throw new ApiError('Не удалось связаться с сервером. Проверьте, что API запущен.', { kind: 'network', cause: error });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  return { requestJson };
}
