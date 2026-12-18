import { next } from '@vercel/functions';
import { COOKIE_NAME, SESSION_TTL_SECONDS, SESSION_REFRESH_WINDOW_SECONDS, authenticatedSessionExpiresAt, createSession, isPublicFreeWindow } from './auth-utils.js';

// Applied before cached/static content: fail closed if either secret is missing.
export default async function middleware(request) {
  const url = new URL(request.url);
  // Owner-authorized trial snapshot only. No legacy HUB or API access changes.
  if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname === '/reborn2-trial-20261211.html') return next();
  // OAuth consent is independently authenticated by Supabase Auth; keep plugin connection flows functional.
  if (url.pathname === '/login.html' || url.pathname === '/api/lab-login' || url.pathname.startsWith('/oauth/consent/')) return next();

  // JBC commemorative public window: pages plus read-only HUB endpoints only.
  if (isPublicFreeWindow()) {
    if (!url.pathname.startsWith('/api/')) return next();
    if (request.method === 'GET' && (url.pathname === '/api/hub-data' || url.pathname === '/api/lab-value')) return next();
    if (request.method === 'POST' && url.pathname === '/api/track-view') return next();
  }

  const password = process.env.LAB_HUB_ACCESS_PASSWORD;
  const secret = process.env.LAB_HUB_SESSION_SECRET;
  if (!password || !secret || secret.length < 32) {
    return new Response('LAB HUB is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  // Session signatures are bound to the current password; changing it revokes all older sessions.
  const signingKey = secret + ':' + password;
  const expiresAt = await authenticatedSessionExpiresAt(request.headers.get('cookie'), signingKey);
  if (expiresAt !== null) {
    // Also upgrade valid 7-day cookies issued before this deployment, without another login.
    // Keep old installed HUB/bookmark links working; preserve historical view with archive=1.
    const rankPath = '/reborn2-local-current.html';
    const jraRankPath = '/reborn2-jra-current.html';
    const day = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',weekday:'short'}).format(new Date());
    const defaultRankPath = ['Sat','Sun'].includes(day) ? jraRankPath : rankPath;
    if ((request.method === 'GET' || request.method === 'HEAD') &&
        url.pathname === '/reborn2-trial-20261213.html' && url.searchParams.get('archive') !== '1') {
      return new Response(null,{status:302,headers:{Location:jraRankPath,'Cache-Control':'private, no-store, max-age=0'}});
    }
    if ((request.method === 'GET' || request.method === 'HEAD') &&
        (url.pathname === '/rank' || (['/reborn2-trial-20261214.html','/reborn2-trial-20261215.html'].includes(url.pathname) && url.searchParams.get('archive') !== '1'))) {
      return new Response(null, { status: 302, headers: { Location: url.pathname === '/rank' ? defaultRankPath : rankPath, 'Cache-Control': 'private, no-store, max-age=0' } });
    }
    const response = next();
    if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === rankPath || url.pathname === jraRankPath || /^\/reborn2-trial-\d{8}\.html$/.test(url.pathname)) {
      response.headers.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
    }
    if (expiresAt - Math.floor(Date.now() / 1000) < SESSION_REFRESH_WINDOW_SECONDS) {
      const token = await createSession(signingKey);
      response.headers.set('Set-Cookie', `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`);
      response.headers.set('Cache-Control', 'private, no-store');
    }
    return response;
  }

  if (url.pathname.startsWith('/api/')) {
    return new Response('Unauthorized', { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const login = new URL('/login.html', request.url);
  login.searchParams.set('next', url.pathname + url.search);
  return Response.redirect(login, 302);
}

