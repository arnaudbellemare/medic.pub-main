import env from '../env';

const defaultTrustedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://medic.pub',
  'https://api.medic.pub',
  'https://app.medic.pub',
  'https://staging.medic.pub',
  'https://api-staging.medic.pub',
  'https://dev.medic.pub',
  'https://api-dev.medic.pub'
];

export const getTrustedOrigins = () => {
  const configuredOrigins = env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return Array.from(new Set([...(configuredOrigins?.length ? configuredOrigins : defaultTrustedOrigins), env.NEXT_PUBLIC_APP_URL]));
};

