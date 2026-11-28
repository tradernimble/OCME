/**
 * Keep API host aligned with the page host so the session cookie is same-site.
 * (localhost vs 127.0.0.1 are different sites for SameSite cookies.)
 */
export function apiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:3001/api`;
  }
  return 'http://localhost:3001/api';
}
