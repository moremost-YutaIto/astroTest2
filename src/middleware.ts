import type { MiddlewareHandler } from 'astro';

export const onRequest: MiddlewareHandler = async (context, next) => {
  const response = await next();

  // WordPressの更新を即時反映したいページは、HTML自体もキャッシュさせない
  const path = context.url.pathname;
  const isDynamicContent =
    path === '/magazine/' ||
    path.startsWith('/magazine/') ||
    path === '/news/' ||
    path === '/';

  if (isDynamicContent) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
  }

  return response;
};

