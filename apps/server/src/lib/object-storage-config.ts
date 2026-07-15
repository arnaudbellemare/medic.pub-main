import env from '../env';

type ObjectStoragePurpose = 'documents' | 'deviceImports' | 'backups' | 'auditArchives';

type ObjectStorageConfig = {
  accessKeyId?: string;
  bucket: string;
  endpoint?: string;
  forcePathStyle: boolean;
  provider: string;
  region: string;
  secretAccessKey?: string;
};

const readBoolean = (value: string | undefined, fallback: boolean) => {
  if (value === undefined) {
    return fallback;
  }

  return value === 'true';
};

const required = (value: string | undefined, name: string) => {
  if (!value) {
    throw new Error(`${name} is required for object storage`);
  }

  return value;
};

const getBucketForPurpose = (purpose: ObjectStoragePurpose) => {
  const legacyBucket = env.DO_BUCKET;
  const sharedBucket = env.OBJECT_STORAGE_BUCKET ?? env.FIL_ONE_BUCKET ?? legacyBucket;

  switch (purpose) {
    case 'documents':
      return env.OBJECT_STORAGE_DOCUMENT_BUCKET ?? sharedBucket;
    case 'deviceImports':
      return env.OBJECT_STORAGE_DEVICE_IMPORT_BUCKET ?? sharedBucket;
    case 'backups':
      return env.OBJECT_STORAGE_BACKUP_BUCKET ?? sharedBucket;
    case 'auditArchives':
      return env.OBJECT_STORAGE_AUDIT_ARCHIVE_BUCKET ?? sharedBucket;
  }
};

export const getObjectStorageConfig = (purpose: ObjectStoragePurpose = 'documents'): ObjectStorageConfig => {
  const provider = env.OBJECT_STORAGE_PROVIDER ?? (env.FIL_ONE_ENDPOINT ? 'fil-one' : 's3-compatible');
  const endpoint = env.OBJECT_STORAGE_ENDPOINT ?? env.FIL_ONE_ENDPOINT ?? env.DO_ENDPOINT;
  const accessKeyId = env.OBJECT_STORAGE_ACCESS_KEY_ID ?? env.FIL_ONE_ACCESS_KEY_ID ?? env.DO_SPACES_KEY;
  const secretAccessKey = env.OBJECT_STORAGE_SECRET_ACCESS_KEY ?? env.FIL_ONE_SECRET_ACCESS_KEY ?? env.DO_SPACES_SECRET;
  const region = env.OBJECT_STORAGE_REGION ?? env.FIL_ONE_REGION ?? 'us-east-1';

  const isNativeAws = provider === 'aws-s3';

  return {
    accessKeyId: isNativeAws ? accessKeyId : required(accessKeyId, 'OBJECT_STORAGE_ACCESS_KEY_ID or FIL_ONE_ACCESS_KEY_ID'),
    bucket: required(getBucketForPurpose(purpose), `object storage bucket for ${purpose}`),
    endpoint: isNativeAws ? endpoint : required(endpoint, 'OBJECT_STORAGE_ENDPOINT or FIL_ONE_ENDPOINT'),
    forcePathStyle: readBoolean(
      env.OBJECT_STORAGE_FORCE_PATH_STYLE ?? env.FIL_ONE_FORCE_PATH_STYLE,
      isNativeAws ? false : Boolean(env.FIL_ONE_ENDPOINT)
    ),
    provider,
    region,
    secretAccessKey: isNativeAws
      ? secretAccessKey
      : required(secretAccessKey, 'OBJECT_STORAGE_SECRET_ACCESS_KEY or FIL_ONE_SECRET_ACCESS_KEY')
  };
};

export const assertPrivateObjectStoragePolicy = () => {
  if (env.OBJECT_STORAGE_PUBLIC_ACCESS === 'true' || env.DO_BUCKET_PUBLIC_ACCESS === 'true') {
    throw new Error('Public bucket access is not allowed for patient files');
  }
};
