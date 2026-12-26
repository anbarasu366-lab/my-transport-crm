const CLOUD_API_ORIGIN = 'https://my-transport-crm-498512530012.asia-east1.run.app';

export function apiUrl(path: string): string {
  if (typeof window !== 'undefined') {
    const isCapacitorNative =
      window.location.protocol === 'capacitor:' ||
      (window.location.hostname === 'localhost' && !window.location.port);
    if (isCapacitorNative) {
      return `${CLOUD_API_ORIGIN}${path}`;
    }
  }
  return path;
}
