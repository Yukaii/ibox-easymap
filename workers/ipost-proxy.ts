/**
 * Cloudflare Worker to proxy iPost API requests
 *
 * Deploy this worker to handle CORS for production.
 *
 * Setup:
 * 1. Install wrangler: npm install -g wrangler
 * 2. Login: wrangler login
 * 3. Deploy: wrangler deploy
 */

const IPOST_API_BASE = 'https://ezpost.post.gov.tw/ibox/E_MAP';

// Allowed origins (add your production domain)
const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:3000',
  // Add your production domain here
  'https://ipost.yukai.dev',
];

function getCorsHeaders(origin: string | null): HeadersInit {
  const headers: HeadersInit = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };

  // Check if origin is allowed
  if (origin && ALLOWED_ORIGINS.some(allowed => origin.startsWith(allowed.replace(/:\d+$/, '')))) {
    headers['Access-Control-Allow-Origin'] = origin;
  } else if (origin) {
    // For development, allow localhost
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      headers['Access-Control-Allow-Origin'] = origin;
    }
  }

  return headers;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(origin),
      });
    }

    // Only allow POST to filterMapData2
    if (request.method !== 'POST') {
      return new Response('Method not allowed', {
        status: 405,
        headers: getCorsHeaders(origin),
      });
    }

    // Route: /api/ipost/filterMapData2
    if (url.pathname === '/api/ipost/filterMapData2' || url.pathname === '/filterMapData2') {
      try {
        const body = await request.text();

        const response = await fetch(`${IPOST_API_BASE}/filterMapData2`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'iPost-EasyMap/1.0',
          },
          body: body,
        });

        const data = await response.text();

        return new Response(data, {
          status: response.status,
          headers: {
            ...getCorsHeaders(origin),
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=60', // Cache for 1 minute
          },
        });
      } catch (error) {
        console.error('Proxy error:', error);
        return new Response(JSON.stringify({ error: 'Proxy error' }), {
          status: 500,
          headers: {
            ...getCorsHeaders(origin),
            'Content-Type': 'application/json',
          },
        });
      }
    }

    return new Response('Not found', {
      status: 404,
      headers: getCorsHeaders(origin),
    });
  },
};
