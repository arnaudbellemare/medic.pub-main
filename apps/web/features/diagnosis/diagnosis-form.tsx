'use client';

import { useI18n } from '@/locales/client';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Diagnosis } from '@repo/database/schema';
import { insertDiagnosisSchema } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { Checkbox } from '@repo/ui/components/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = insertDiagnosisSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

export const codingSystemOptions = [
  { value: 'ICD-11', label: 'ICD-11' },
  { value: 'SNOMED CT', label: 'SNOMED CT' }
];

export const DiagnosisForm = ({
  diagnosis,
  onSubmit
}: {
  diagnosis?: Diagnosis;
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const submit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...diagnosis,
      codingSystem: diagnosis?.codingSystem || 'ICD-11',
      code: diagnosis?.code ?? '',
      name: diagnosis?.name ?? '',
      description: diagnosis?.description ?? '',
      isCategory: diagnosis?.isCategory ?? false,
      parentCode: diagnosis?.parentCode ?? ''
    }
  });

  const { isDirty } = form.formState;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-6'>
          {/* Informations de base */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('diagnosis.form.sections.basic')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='code'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('diagnosis.form.fields.code')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('diagnosis.form.fields.codePlaceholder')}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('diagnosis.form.fields.name')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('diagnosis.form.fields.namePlaceholder')}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('diagnosis.form.fields.description')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('diagnosis.form.fields.descriptionPlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Système de codage */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('diagnosis.form.sections.coding')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='codingSystem'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('diagnosis.form.fields.codingSystem')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'ICD-11'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('diagnosis.form.fields.codingSystemPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {codingSystemOptions.map((option) => (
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
          </div>

          {/* Structure hiérarchique */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('diagnosis.form.sections.hierarchy')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              <FormField
                control={form.control}
                name='parentCode'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('diagnosis.form.fields.parentCode')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('diagnosis.form.fields.parentCodePlaceholder')}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Propriétés booléennes */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('diagnosis.form.sections.properties')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              <FormField
                control={form.control}
                name='isCategory'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-start space-x-3 space-y-0'>
                    <FormControl>
                      <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} />
                    </FormControl>
                    <div className='space-y-1 leading-none'>
                      <FormLabel>{t('diagnosis.form.fields.isCategory')}</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>

        <div className='flex justify-end space-x-4'>
          <Button type='button' variant='outline' onClick={() => router.back()}>
            {t('diagnosis.form.buttons.cancel')}
          </Button>
          <Button type='submit' disabled={isLoading || !isDirty} className='min-w-[120px]'>
            {isLoading
              ? t('diagnosis.form.buttons.saving')
              : diagnosis
                ? t('diagnosis.form.buttons.update')
                : t('diagnosis.form.buttons.create')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
