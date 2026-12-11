export function request(path: string, init?: RequestInit): Promise<Response> {
  const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
  return fetch(`${base}/${path.replace(/^\/+/, "")}`, init);
}
