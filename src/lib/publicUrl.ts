/** Build a URL for a file in the public directory, respecting Vite's deployment base. */
export function publicUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}
