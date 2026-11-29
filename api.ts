/** Central API URL resolver for browser and Capacitor builds. */
const configuredBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
const fallbackBase = 'https://ais-dev-rlv544i772qkkycncx2tj7-757920582973.us-west2.run.app';
export const API_BASE_URL = (configuredBase || fallbackBase).replace(/\/+$/, '');
export function apiUrl(path: string): string {
  return `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;
}
