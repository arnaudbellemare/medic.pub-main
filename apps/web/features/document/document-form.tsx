'use client';

import { useDocumentTypeOptions } from './use-document-type-options';
import { UploadFileInput } from '@/components/upload-file-input';
import { useFileByKey } from '@/hooks/use-file-by-key';
import { useI18n } from '@/locales/client';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Document } from '@repo/database/schema';
import { insertDocumentSchema } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = insertDocumentSchema.omit({
  id: true,
  profileId: true,
  source: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

export const DocumentForm = ({
  document,
  onSubmit,
  disabled = false
}: {
  document?: Document;
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
  disabled?: boolean;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const [fileKey, setFileKey] = useState<string | undefined>(document?.path ?? undefined);
  const fileQuery = useFileByKey(fileKey);
  const typeOptions = useDocumentTypeOptions();

  const submit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...document,
      type: document?.type || 'PRESCRIPTION',
      timestamp: document?.timestamp || new Date().toISOString(),
      description: document?.description || '',
      title: document?.title || ''
    }
  });

  useEffect(() => {
    if (document?.path) {
      setFileKey(document.path);
    }
  }, [document?.path]);

  useEffect(() => {
    const path = form.watch('path');
    if (path) {
      setFileKey(path);
    }
  }, [form.watch('path')]);

  const { isDirty } = form.formState;

  // Fonction pour déterminer le type de fichier et son affichage approprié
  const renderFilePreview = () => {
    const fileData = fileQuery.data;
    if (!fileData) return null;

    if (fileData.contentType.startsWith('image/')) {
      return (
        <img
          src={fileData.url}
          alt={t('document.documentPreview')}
          className='max-h-96 max-w-full rounded border'
          style={{ objectFit: 'contain', margin: '0 auto' }}
        />
      );
    } else if (fileData.contentType === 'application/pdf') {
      return (
        <iframe
          src={fileData.url}
          title={t('document.documentPreview')}
          className='w-full h-96 border rounded'
          style={{ minHeight: 400 }}
        />
      );
    } else {
      return (
        <div className='p-4 border rounded bg-gray-50 text-center'>
          <p>
            {t('document.fileType')} {fileData.contentType}
          </p>
          <Button
            variant='link'
            onClick={() => {
              if (fileData) {
                window.open(fileData.url, '_blank');
              }
            }}
          >
            {t('document.openInNewTab')}
          </Button>
        </div>
      );
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-3'>
          <div className='flex flex-col gap-3'>
            <div className='flex flex-col md:flex-row gap-3'>
              <FormField
                control={form.control}
                name='title'
                render={({ field }) => (
                  <FormItem className='flex-1'>
                    <FormLabel>
                      {t('document.form.fields.title')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder={t('document.form.fields.titlePlaceholder')} {...field} className='w-full' />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='type'
                render={({ field }) => (
                  <FormItem className='flex-1'>
                    <FormLabel>
                      {t('document.form.fields.type')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'PRESCRIPTION'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('document.form.fields.typePlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {typeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='timestamp'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('document.form.fields.documentDate')} <span className='text-red-500'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type='datetime-local'
                      value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          field.onChange(new Date(e.target.value).toISOString());
                        }
                      }}
                      className='w-full'
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem className='col-span-2'>
                  <FormLabel>
                    {t('document.form.fields.description')} <span className='text-red-500'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('document.form.fields.descriptionPlaceholder')}
                      className='w-full'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {!document && (
            <FormField
              control={form.control}
              name='path'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('document.form.fields.file')} <span className='text-red-500'>*</span>
                  </FormLabel>
                  <FormControl>
                    <UploadFileInput setKey={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <div className='flex flex-col gap-3'>
            {fileQuery.isFetching && (
              <div className='flex justify-center py-4'>
                <LoadingSpinner />
              </div>
            )}

            {fileQuery.data && <div className='mb-2 flex justify-center'>{renderFilePreview()}</div>}

            <Button
              variant={'secondary'}
              onClick={() => {
                if (!fileQuery.data) return;

                // Créer un élément anchor pour le téléchargement
                const a = window.document.createElement('a');
                a.href = fileQuery.data.url;
                a.download = fileQuery.data.filename || 'document';
                a.target = '_blank';
                a.click();
              }}
              type='button'
              disabled={!fileQuery.data}
            >
              {t('document.downloadFile')}
            </Button>
          </div>
        </div>
        <div className='flex flex-col gap-4 md:flex-row'>
          <Button type='button' variant={'outline'} className='flex-1' onClick={() => router.back()}>
            {t('document.form.buttons.goBack')}
          </Button>
          {!disabled && (
            <Button type='submit' variant={'default'} className='flex-1 md:flex-[2]' disabled={isLoading || !isDirty}>
              {isLoading
                ? t('document.form.buttons.saving')
                : document
                  ? t('document.form.buttons.update')
                  : t('document.form.buttons.create')}
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
};
