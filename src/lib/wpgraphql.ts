type GraphQLErrorPayload = {
  message: string;
  path?: Array<string | number>;
  extensions?: Record<string, unknown>;
};

type GraphQLResponse<T> = {
  data?: T;
  errors?: GraphQLErrorPayload[];
};

function base64Encode(input: string): string {
  // Node (SSR) / Browser の両対応（型定義に依存しない）
  if (typeof globalThis.btoa === 'function') return globalThis.btoa(input);
  const NodeBuffer = (globalThis as any).Buffer as
    | { from: (s: string) => { toString: (encoding: 'base64') => string } }
    | undefined;
  if (!NodeBuffer) throw new Error('No base64 encoder available in this runtime');
  return NodeBuffer.from(input).toString('base64');
}

export async function wpGraphQL<
  TData,
  TVariables extends Record<string, unknown> = Record<string, unknown>,
>(
  query: string,
  variables?: TVariables
): Promise<TData> {
  const url = (import.meta.env.WP_GRAPHQL_URL as string | undefined) ?? 'https://test.moremost.jp/graphql';
  const basicUser = import.meta.env.WP_BASIC_USER as string | undefined;
  const basicPass = import.meta.env.WP_BASIC_PASS as string | undefined;
  const basicAuth =
    basicUser && basicPass ? `Basic ${base64Encode(`${basicUser}:${basicPass}`)}` : undefined;

  const res = await fetch(url, {
    method: 'POST',
    // SSR時にCloudflare側のキャッシュに乗らないようにする
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      'cache-control': 'no-cache',
      ...(basicAuth ? { authorization: basicAuth } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  const contentType = res.headers.get('content-type') ?? '';
  const bodyText = await res.text();

  if (!res.ok) {
    throw new Error(
      `[wpGraphQL] HTTP ${res.status} ${res.statusText} (${contentType}): ${bodyText.slice(0, 200)}`
    );
  }

  if (!contentType.includes('application/json')) {
    throw new Error(`[wpGraphQL] Unexpected content-type: ${contentType} ${bodyText.slice(0, 200)}`);
  }

  const payload = JSON.parse(bodyText) as GraphQLResponse<TData>;
  if (payload.errors?.length) {
    const first = payload.errors[0];
    throw new Error(`[wpGraphQL] ${first.message}`);
  }

  if (!payload.data) {
    throw new Error('[wpGraphQL] Missing data in response');
  }

  return payload.data;
}

