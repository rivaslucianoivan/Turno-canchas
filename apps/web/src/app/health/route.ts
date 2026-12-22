/** Indica que la web está en funcionamiento. */
export function GET(): Response {
  return Response.json({ status: 'ok' });
}
