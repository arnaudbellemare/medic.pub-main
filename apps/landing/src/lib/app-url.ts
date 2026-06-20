const defaultAppUrl = 'https://app.medic.pub';

export function getAppUrl(path = '') {
  const baseUrl = (process.env.NEXT_PUBLIC_WEB_APP_URL || process.env.NEXT_PUBLIC_APP_URL || defaultAppUrl).replace(
    /\/$/,
    ''
  );
  const normalizedPath = path.length === 0 ? '' : path.startsWith('/') ? path : `/${path}`;

  return `${baseUrl}${normalizedPath}`;
}

export default getAppUrl;
