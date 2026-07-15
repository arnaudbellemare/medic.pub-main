import { getMimeType, validateAndPrepareUploadFile } from './file-security';
import { assertPrivateObjectStoragePolicy, getObjectStorageConfig } from './object-storage-config';
import env from '../env';
import { GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3 } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { File as FormDataFile } from 'formdata-node';

const storageConfig = getObjectStorageConfig('documents');

const explicitCredentials = storageConfig.accessKeyId && storageConfig.secretAccessKey
  ? { accessKeyId: storageConfig.accessKeyId, secretAccessKey: storageConfig.secretAccessKey }
  : undefined;

const client = new S3({
  forcePathStyle: storageConfig.forcePathStyle,
  endpoint: storageConfig.endpoint,
  region: storageConfig.region,
  credentials: explicitCredentials
});

const getSignedUrlExpirySeconds = () => {
  const configuredValue = env.SIGNED_URL_EXPIRES_SECONDS ?? 300;
  if (!Number.isFinite(configuredValue) || configuredValue <= 0) {
    return 300;
  }

  return Math.min(configuredValue, 900);
};

type UploadFileOptions = {
  clinicId?: string | null;
  organizationId?: string | null;
  profileId?: string | null;
  purpose?: 'documents' | 'device-imports' | 'imaging' | 'audit-archives';
  uploadedBy?: string | null;
};

const sanitizeObjectKeyPart = (value: string) => value.replace(/[^a-zA-Z0-9._=-]/g, '_').slice(0, 160);

const buildTenantAwareObjectKey = (file: FormDataFile, options: UploadFileOptions = {}) => {
  const randomId = randomUUID();
  const filename = sanitizeObjectKeyPart(file.name || 'upload');
  const organizationId = options.organizationId ?? 'unassigned-org';
  const clinicId = options.clinicId ?? 'unassigned-clinic';
  const profileId = options.profileId ?? 'unassigned-profile';
  const purpose = options.purpose ?? 'documents';

  return `org/${organizationId}/clinic/${clinicId}/profile/${profileId}/${purpose}/${randomId}-${filename}`;
};

export const uploadFileToObjectStorage = async (file: FormDataFile, options: UploadFileOptions = {}) => {
  try {
    assertPrivateObjectStoragePolicy();

    const key = buildTenantAwareObjectKey(file, options);
    const { buffer, contentType, malwareScan } = await validateAndPrepareUploadFile(file);

    await client.send(
      new PutObjectCommand({
        Bucket: storageConfig.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        Metadata: {
          storageProvider: storageConfig.provider,
          organizationId: options.organizationId ?? '',
          clinicId: options.clinicId ?? '',
          profileId: options.profileId ?? '',
          uploadedBy: options.uploadedBy ?? '',
          lifecyclePurpose: options.purpose ?? 'documents',
          malwareScanStatus: malwareScan.status,
          malwareScanProvider: malwareScan.provider || 'none'
        }
      })
    );

    return key;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw new Error('An error occurred while uploading the file');
  }
};

export const getFileUrlByKey = async (key: string) => {
  assertPrivateObjectStoragePolicy();

  const command = new GetObjectCommand({
    Bucket: storageConfig.bucket,
    Key: key
  });
  return await getSignedUrl(client, command, { expiresIn: getSignedUrlExpirySeconds() });
};

export const getFileUrlsByKeys = async (keys: string[]) => {
  return await Promise.all(
    keys.map(async (key) => {
      const command = new GetObjectCommand({
        Bucket: storageConfig.bucket,
        Key: key
      });
      return getSignedUrl(client, command, { expiresIn: getSignedUrlExpirySeconds() });
    })
  );
};

export const getFileBufferByKey = async (key: string) => {
  const command = new GetObjectCommand({
    Bucket: storageConfig.bucket,
    Key: key
  });
  const response = await client.send(command);
  if (!response.Body) {
    throw new Error('File not found');
  }
  const chunks: Buffer[] = [];
  for await (const chunk of response.Body as any) {
    chunks.push(Buffer.from(chunk));
  }
  const buffer = Buffer.concat(chunks);

  // Si le type de contenu est toujours application/octet-stream, essayer de le détecter à partir du nom de fichier
  let contentType = response.ContentType || 'application/octet-stream';
  if (contentType === 'application/octet-stream' && key) {
    contentType = getMimeType(key);
  }

  return {
    buffer,
    contentType,
    contentLength: response.ContentLength || buffer.length,
    contentDisposition: response.ContentDisposition
  };
};

export const uploadFileToS3 = uploadFileToObjectStorage;

export const checkObjectStorageReadiness = async () => {
  assertPrivateObjectStoragePolicy();
  await client.send(new HeadBucketCommand({ Bucket: storageConfig.bucket }));
};
