export function isCapEndpoint(endpoint: string, origin: string): boolean {
  const base = `${origin}/_cap/`
  return endpoint.startsWith(base) && /^[\w-]+\/$/.test(endpoint.slice(base.length))
}
