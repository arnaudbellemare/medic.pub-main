export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeEmailUrl(value: string): string {
  try {
    const url = new URL(value);
    const isLocalDevelopment =
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1');

    if (url.protocol === 'https:' || isLocalDevelopment) {
      return escapeHtml(url.toString());
    }
  } catch {
    // Fall through to a harmless anchor.
  }

  return '#';
}
