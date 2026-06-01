// Small formatting helpers used across screens.
// Kept dependency-free so they're safe to import from anywhere.

/**
 * Human-friendly byte size — "2.4 MB", "1.1 GB", etc.
 * Uses base 1024 (binary), since that's what iOS / Android Photos UIs use.
 */
export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
