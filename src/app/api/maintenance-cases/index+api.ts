const UPSTREAM_URL = 'http://localhost:5034/api/maintenance-cases';

export async function POST(request: Request) {
  const response = await fetch(UPSTREAM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  });
  const body = await response.text();

  return new Response(body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/json',
    },
  });
}

export async function GET(request: Request) {
  const { search } = new URL(request.url);
  const response = await fetch(`${UPSTREAM_URL}${search}`);
  const body = await response.text();

  return new Response(body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/json',
    },
  });
}
