const UPSTREAM_URL = 'http://localhost:5034/api/maintenance-cases';

async function proxy(request: Request, id: string) {
  const response = await fetch(`${UPSTREAM_URL}/${id}`, {
    method: request.method,
    headers: { 'Content-Type': 'application/json' },
    body: request.method === 'DELETE' ? undefined : await request.text(),
  });
  if (response.status === 204) {
    return new Response(null, { status: 204 });
  }

  const body = await response.text();

  return new Response(body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/json',
    },
  });
}

export function PUT(request: Request, params: Record<string, string>) {
  return proxy(request, params.id);
}

export function DELETE(request: Request, params: Record<string, string>) {
  return proxy(request, params.id);
}
