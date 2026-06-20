'use client';

import { useDiagnosisById } from '../diagnosis/use-diagnosis-by-id';
import { useSearchDiagnoses } from '../diagnosis/use-search-diagnoses';
import { useDiagnosisSeverityOptions } from './use-diagnosis-severity-options';
import { useDiagnosisStatusOptions } from './use-diagnosis-status-options';
import { useI18n } from '@/locales/client';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ProfileDiagnosis } from '@repo/database/schema';
import { insertProfileDiagnosisSchema } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { Checkbox } from '@repo/ui/components/checkbox';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@repo/ui/components/command';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import { cn } from '@repo/ui/lib/utils';
import { Check, ChevronsUpDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = insertProfileDiagnosisSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

export const ProfileDiagnosisForm = ({
  profileDiagnosis,
  onSubmit
}: {
  profileDiagnosis?: ProfileDiagnosis;
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [diagnosisSearchOpen, setDiagnosisSearchOpen] = useState(false);
  const [diagnosisSearchText, setDiagnosisSearchText] = useState('');
  const router = useRouter();
  const diagnosisSearchQuery = useSearchDiagnoses(diagnosisSearchText);
  const selectedDiagnosisQuery = useDiagnosisById(profileDiagnosis?.diagnosisId);
  const diagnosisSeverityOptions = useDiagnosisSeverityOptions();
  const diagnosisStatusOptions = useDiagnosisStatusOptions();

  const submit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...profileDiagnosis,
      severity: profileDiagnosis?.severity || 'MILD',
      status: profileDiagnosis?.status || 'ACTIVE',
      isActive: profileDiagnosis?.isActive ?? true,
      diagnosedBy: profileDiagnosis?.diagnosedBy ?? '',
      personalSymptoms: profileDiagnosis?.personalSymptoms ?? '',
      personalTriggers: profileDiagnosis?.personalTriggers ?? '',
      treatment: profileDiagnosis?.treatment ?? '',
      notes: profileDiagnosis?.notes ?? '',
      firstObserved: profileDiagnosis?.firstObserved || undefined,
      lastOccurrence: profileDiagnosis?.lastOccurrence || undefined,
      diagnosisId: profileDiagnosis?.diagnosisId ?? ''
    }
  });

  const { isDirty } = form.formState;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-6'>
          {/* Sélection du diagnostic */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('profileDiagnosis.form.sections.diagnosis')}</h3>
            <FormField
              control={form.control}
              name='diagnosisId'
              render={({ field }) => (
                <FormItem className='flex flex-col'>
                  <FormLabel>
                    {t('profileDiagnosis.form.fields.diagnosis')} <span className='text-red-500'>*</span>
                  </FormLabel>
                  <Popover open={diagnosisSearchOpen} onOpenChange={setDiagnosisSearchOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant='outline'
                          role='combobox'
                          aria-expanded={diagnosisSearchOpen}
                          className='w-full justify-between'
                        >
                          {field.value
                            ? selectedDiagnosisQuery.data?.name ||
                              diagnosisSearchQuery.data?.find((diagnosis) => diagnosis.id === field.value)?.name
                            : t('profileDiagnosis.searchPlaceholder')}
                          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className='w-full p-0'>
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder={t('profileDiagnosis.searchPlaceholder')}
                          value={diagnosisSearchText}
                          onValueChange={setDiagnosisSearchText}
                        />
                        <CommandEmpty className='p-3 text-sm text-muted-foreground'>
                          {diagnosisSearchQuery.isFetching && t('profileDiagnosis.searchEmpty.searching')}

                          {!diagnosisSearchQuery.isFetching && (
                            <>
                              {diagnosisSearchText.length < 4 && t('profileDiagnosis.searchEmpty.minChars')}
                              {diagnosisSearchQuery.data?.length === 0 && t('profileDiagnosis.searchEmpty.noResults')}
                            </>
                          )}
                        </CommandEmpty>
                        <CommandGroup>
                          {diagnosisSearchQuery.data?.map((diagnosis) => (
                            <CommandItem
                              key={diagnosis.id}
                              value={diagnosis.id}
                              onSelect={(currentValue) => {
                                field.onChange(currentValue === field.value ? '' : currentValue);
                                setDiagnosisSearchOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  'mr-2 h-4 w-4',
                                  field.value === diagnosis.id ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                              <div>
                                <div className='font-medium text-sm'>{diagnosis.name}</div>
                                {(diagnosis.description?.length || 0) > 0 && (
                                  <div className='text-sm text-muted-foreground'>{diagnosis.description}</div>
                                )}
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Informations de base */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('profileDiagnosis.form.sections.general')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='severity'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('profileDiagnosis.form.fields.severity')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'MILD'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('profileDiagnosis.form.fields.severityPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {diagnosisSeverityOptions.map((option) => (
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
              <FormField
                control={form.control}
                name='status'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('profileDiagnosis.form.fields.status')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'ACTIVE'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('profileDiagnosis.form.fields.statusPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {diagnosisStatusOptions.map((option) => (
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

          {/* Dates importantes */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('profileDiagnosis.form.sections.dates')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='firstObserved'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('profileDiagnosis.form.fields.firstObserved')}</FormLabel>
                    <FormControl>
                      <Input
                        type='date'
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value || undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='lastOccurrence'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('profileDiagnosis.form.fields.lastOccurrence')}</FormLabel>
                    <FormControl>
                      <Input
                        type='date'
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value || undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Informations médicales */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('profileDiagnosis.form.sections.medical')}</h3>
            <FormField
              control={form.control}
              name='diagnosedBy'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profileDiagnosis.form.fields.diagnosedBy')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('profileDiagnosis.form.fields.diagnosedByPlaceholder')}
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
              name='personalSymptoms'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profileDiagnosis.form.fields.personalSymptoms')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('profileDiagnosis.form.fields.personalSymptomsPlaceholder')}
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
              name='personalTriggers'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profileDiagnosis.form.fields.personalTriggers')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('profileDiagnosis.form.fields.personalTriggersPlaceholder')}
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
              name='treatment'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profileDiagnosis.form.fields.treatment')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('profileDiagnosis.form.fields.treatmentPlaceholder')}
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
              name='notes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('profileDiagnosis.form.fields.notes')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('profileDiagnosis.form.fields.notesPlaceholder')}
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

        <div className='flex justify-end space-x-4'>
          <Button type='button' variant='outline' onClick={() => router.back()}>
            {t('profileDiagnosis.form.buttons.cancel')}
          </Button>
          <Button type='submit' disabled={isLoading || !isDirty} className='min-w-[120px]'>
            {isLoading
              ? t('profileDiagnosis.form.buttons.saving')
              : profileDiagnosis
                ? t('profileDiagnosis.form.buttons.update')
                : t('profileDiagnosis.form.buttons.create')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
