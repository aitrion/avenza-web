/**
 * Saves a downloaded blob under `filename` through a temporary object URL and
 * `<a download>`. The URL is revoked on the next tick, after the browser has
 * started the download. Used for downloads fetched with the authenticated API
 * client (report CSVs), so no token ever appears in a link.
 */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
