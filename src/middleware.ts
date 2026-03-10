import { NextRequest, NextResponse } from 'next/server';

const MC_API_TOKEN = process.env.MC_API_TOKEN;
const BASIC_AUTH_USER = process.env.BASIC_AUTH_USER;
const BASIC_AUTH_PASSWORD = process.env.BASIC_AUTH_PASSWORD;

if (!MC_API_TOKEN) {
  console.warn('[SECURITY WARNING] MC_API_TOKEN not set - API authentication is DISABLED (local dev mode)');
}

function isSameOriginRequest(request: NextRequest): boolean {
  const host = request.headers.get('host');
  if (!host) return false;

  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  if (!origin && !referer) return false;

  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host === host) return true;
    } catch {}
  }

  if (referer) {
    try {
      const refererUrl = new URL(referer);
      if (refererUrl.host === host) return true;
    } catch {}
  }

  return false;
}

const DEMO_MODE = process.env.DEMO_MODE === 'true';
if (DEMO_MODE) {
  console.log('[DEMO] Running in demo mode — all write operations are blocked');
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Basic Auth check for all UI routes and API routes if enabled
  if (BASIC_AUTH_USER && BASIC_AUTH_PASSWORD) {
    // Only apply basic auth to browser requests or UI paths
    // But actually, protecting everything with basic auth is safe, EXCEPT for external API calls that might use Bearer token.
    // If it's an API route and has a Bearer token matching MC_API_TOKEN, we can bypass Basic Auth.
    const authHeader = request.headers.get('authorization');
    let hasValidApiToken = false;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      if (token === MC_API_TOKEN) hasValidApiToken = true;
    }
    
    // Check Basic Auth
    if (!hasValidApiToken) {
      if (!authHeader || !authHeader.startsWith('Basic ')) {
        return new NextResponse('Authentication required', {
          status: 401,
          headers: { 'WWW-Authenticate': 'Basic realm="Mission Control"' }
        });
      }

      const basicAuth = authHeader.split(' ')[1];
      const [user, pwd] = Buffer.from(basicAuth, 'base64').toString().split(':');

      if (user !== BASIC_AUTH_USER || pwd !== BASIC_AUTH_PASSWORD) {
        return new NextResponse('Authentication required', {
          status: 401,
          headers: { 'WWW-Authenticate': 'Basic realm="Mission Control"' }
        });
      }
    }
  }

  // Only protect /api/* routes with API Token logic below
  if (!pathname.startsWith('/api/')) {
    if (DEMO_MODE) {
      const response = NextResponse.next();
      response.headers.set('X-Demo-Mode', 'true');
      return response;
    }
    return NextResponse.next();
  }

  // Demo mode: block all write operations
  if (DEMO_MODE) {
    const method = request.method.toUpperCase();
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      return NextResponse.json(
        { error: 'Demo mode — this is a read-only instance.' },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  if (!MC_API_TOKEN) {
    return NextResponse.next();
  }

  if (isSameOriginRequest(request)) {
    return NextResponse.next();
  }

  if (pathname === '/api/events/stream') {
    const queryToken = request.nextUrl.searchParams.get('token');
    if (queryToken && queryToken === MC_API_TOKEN) {
      return NextResponse.next();
    }
  }

  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const token = authHeader.substring(7);
  
  if (token !== MC_API_TOKEN) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/:path*',
};