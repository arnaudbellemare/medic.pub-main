import { validateAndPrepareUploadFile } from './file-security';
import { File } from 'formdata-node';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('upload security validation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('accepts an allowed PDF with a valid signature', async () => {
    const file = new File([Buffer.from('%PDF-1.7\n')], 'report.pdf', { type: 'application/pdf' });

    await expect(validateAndPrepareUploadFile(file)).resolves.toMatchObject({
      contentType: 'application/pdf',
      malwareScan: { status: 'SKIPPED' }
    });
  });

  it('rejects unsupported extensions', async () => {
    const file = new File([Buffer.from('<html></html>')], 'payload.html', { type: 'text/html' });

    await expect(validateAndPrepareUploadFile(file)).rejects.toThrow('File type is not allowed');
  });

  it('rejects PDF files with an invalid signature', async () => {
    const file = new File([Buffer.from('not-a-pdf')], 'report.pdf', { type: 'application/pdf' });

    await expect(validateAndPrepareUploadFile(file)).rejects.toThrow('PDF signature is invalid');
  });

  it('calls the malware scan hook when configured', async () => {
    vi.stubEnv('MALWARE_SCAN_URL', 'https://scanner.local/scan');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ clean: true, provider: 'test-scanner' }), { status: 200 }))
    );

    const file = new File([Buffer.from('%PDF-1.7\n')], 'report.pdf', { type: 'application/pdf' });

    await expect(validateAndPrepareUploadFile(file)).resolves.toMatchObject({
      malwareScan: { status: 'CLEAN', provider: 'test-scanner' }
    });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('fails closed when the malware scanner rejects a file', async () => {
    vi.stubEnv('MALWARE_SCAN_URL', 'https://scanner.local/scan');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ clean: false, provider: 'test-scanner' }), { status: 200 }))
    );

    const file = new File([Buffer.from('%PDF-1.7\n')], 'eicar-test.pdf', { type: 'application/pdf' });

    await expect(validateAndPrepareUploadFile(file)).rejects.toThrow('Malware scan rejected the file');
  });

  it('fails closed when the malware scanner is unavailable', async () => {
    vi.stubEnv('MALWARE_SCAN_URL', 'https://scanner.local/scan');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));

    const file = new File([Buffer.from('%PDF-1.7\n')], 'report.pdf', { type: 'application/pdf' });

    await expect(validateAndPrepareUploadFile(file)).rejects.toThrow('Malware scan failed');
  });
});
