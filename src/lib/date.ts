export function safeIsoDate(d: any, fallback?: string): string {
  if (!d) return fallback ?? new Date().toISOString();
  if (d instanceof Date) {
    return isNaN(d.getTime()) ? (fallback ?? new Date().toISOString()) : d.toISOString();
  }
  if (typeof d === "string") {
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? d : parsed.toISOString();
  }
  if (typeof d === "number") {
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? (fallback ?? new Date().toISOString()) : parsed.toISOString();
  }
  return fallback ?? new Date().toISOString();
}

export function safeIsoDateNullable(d: any): string | null {
  if (!d) return null;
  if (d instanceof Date) {
    return isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof d === "string") {
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? d : parsed.toISOString();
  }
  if (typeof d === "number") {
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  return null;
}
