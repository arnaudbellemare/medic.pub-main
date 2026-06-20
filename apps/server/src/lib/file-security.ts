import env from '../env';
import { File as FormDataFile } from 'formdata-node';

export const MAX_UPLOAD_BYTES = 25_000_000;

const allowedMimeTypes = new Set([
  'application/dicom',
  'application/json',
  'application/msword',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/xml',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
  'text/plain',
  'text/xml',
  'x-application/hl7-v2'
]);

const extensionMimeTypes: Record<string, string> = {
  csv: 'text/csv',
  dcm: 'application/dicom',
  dicom: 'application/dicom',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  gif: 'image/gif',
  hl7: 'x-application/hl7-v2',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  json: 'application/json',
  pdf: 'application/pdf',
  png: 'image/png',
  txt: 'text/plain',
  webp: 'image/webp',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xml: 'application/xml'
};

type MalwareScanResult = {
  status: 'CLEAN' | 'SKIPPED';
  provider?: string;
};

export class FileSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileSecurityError';
  }
}

export const getMimeType = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase();
  return extensionMimeTypes[ext || ''] || 'application/octet-stream';
};

const assertAllowedExtension = (filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();

  if (!ext || !(ext in extensionMimeTypes)) {
    throw new FileSecurityError('File type is not allowed');
  }
};

const assertAllowedMimeType = (mimeType: string) => {
  if (!allowedMimeTypes.has(mimeType)) {
    throw new FileSecurityError('File MIME type is not allowed');
  }
};

const assertSafeSignature = (buffer: Buffer, contentType: string) => {
  if (contentType === 'application/pdf' && buffer.slice(0, 4).toString() !== '%PDF') {
    throw new FileSecurityError('PDF signature is invalid');
  }

  if (contentType === 'image/png' && buffer.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new FileSecurityError('PNG signature is invalid');
  }

  if (contentType === 'image/jpeg' && !(buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)) {
    throw new FileSecurityError('JPEG signature is invalid');
  }
};

const runMalwareScanHook = async (buffer: Buffer, filename: string, contentType: string): Promise<MalwareScanResult> => {
  const scanUrl = process.env.MALWARE_SCAN_URL || env.MALWARE_SCAN_URL;

  if (!scanUrl) {
    return { status: 'SKIPPED' };
  }

  const response = await fetch(scanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': contentType,
      'X-Filename': encodeURIComponent(filename)
    },
    body: buffer
  });

  if (!response.ok) {
    throw new FileSecurityError('Malware scan failed');
  }

  const result = (await response.json()) as { clean?: boolean; provider?: string };

  if (!result.clean) {
    throw new FileSecurityError('Malware scan rejected the file');
  }

  return { status: 'CLEAN', provider: result.provider };
};

export const validateAndPrepareUploadFile = async (file: FormDataFile) => {
  if (!file.name?.trim()) {
    throw new FileSecurityError('File name is required');
  }

  if (file.size <= 0) {
    throw new FileSecurityError('File is empty');
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new FileSecurityError('File size exceeds the allowed limit');
  }

  assertAllowedExtension(file.name);

  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = file.type || getMimeType(file.name);

  assertAllowedMimeType(contentType);
  assertSafeSignature(buffer, contentType);

  const malwareScan = await runMalwareScanHook(buffer, file.name, contentType);

  return {
    buffer,
    contentType,
    malwareScan
  };
};
