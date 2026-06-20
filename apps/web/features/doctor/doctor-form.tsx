'use client';

import { useDoctorSpecialityOptions } from './use-doctor-speciality-options';
import { useI18n } from '@/locales/client';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Doctor } from '@repo/database/schema';
import { insertDoctorSchema } from '@repo/database/schema';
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

const formSchema = insertDoctorSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

export const DoctorForm = ({
  doctor,
  onSubmit
}: {
  doctor?: Doctor;
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const specialtyOptions = useDoctorSpecialityOptions();

  const submit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...doctor,
      specialty: doctor?.specialty || 'GENERAL_PRACTITIONER',
      acceptsInsurance: doctor?.acceptsInsurance ?? true,
      isPreferred: doctor?.isPreferred ?? false,
      firstName: doctor?.firstName ?? '',
      lastName: doctor?.lastName ?? '',
      practiceName: doctor?.practiceName ?? '',
      address: doctor?.address ?? '',
      city: doctor?.city ?? '',
      state: doctor?.state ?? '',
      zipCode: doctor?.zipCode ?? '',
      phoneNumber: doctor?.phoneNumber ?? '',
      email: doctor?.email ?? '',
      licenseNumber: doctor?.licenseNumber ?? '',
      acceptedInsurances: doctor?.acceptedInsurances ?? '',
      officeHours: doctor?.officeHours ?? '',
      notes: doctor?.notes ?? '',
      website: doctor?.website ?? '',
      rating: doctor?.rating || undefined
    }
  });

  const { isDirty } = form.formState;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-6'>
          {/* Informations de base */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('doctor.form.sections.personal')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='firstName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('doctor.form.fields.firstName')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder={t('doctor.form.fields.firstNamePlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='lastName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('doctor.form.fields.lastName')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Input placeholder={t('doctor.form.fields.lastNamePlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='specialty'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('doctor.form.fields.specialty')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'GENERAL_PRACTITIONER'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('doctor.form.fields.specialtyPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {specialtyOptions.map((option) => (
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
                name='licenseNumber'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.licenseNumber')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('doctor.form.fields.licenseNumberPlaceholder')}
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

          {/* Informations de pratique */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('doctor.form.sections.practice')}</h3>
            <FormField
              control={form.control}
              name='practiceName'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('doctor.form.fields.practiceName')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('doctor.form.fields.practiceNamePlaceholder')}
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
              name='address'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('doctor.form.fields.address')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('doctor.form.fields.addressPlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              <FormField
                control={form.control}
                name='city'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.city')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('doctor.form.fields.cityPlaceholder')}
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
                name='state'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.state')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('doctor.form.fields.statePlaceholder')}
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
                name='zipCode'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.zipCode')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('doctor.form.fields.zipCodePlaceholder')}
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

          {/* Contact */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('doctor.form.sections.contact')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='phoneNumber'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.phoneNumber')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('doctor.form.fields.phoneNumberPlaceholder')}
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
                name='email'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.email')}</FormLabel>
                    <FormControl>
                      <Input
                        type='email'
                        placeholder={t('doctor.form.fields.emailPlaceholder')}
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
              name='website'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('doctor.form.fields.website')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('doctor.form.fields.websitePlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Assurances et horaires */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('doctor.form.sections.insurance')}</h3>
            <FormField
              control={form.control}
              name='acceptsInsurance'
              render={({ field }) => (
                <FormItem className='flex flex-row items-start space-x-3 space-y-0'>
                  <FormControl>
                    <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} />
                  </FormControl>
                  <div className='space-y-1 leading-none'>
                    <FormLabel>{t('doctor.form.fields.acceptsInsurance')}</FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='acceptedInsurances'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('doctor.form.fields.acceptedInsurances')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('doctor.form.fields.acceptedInsurancesPlaceholder')}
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
              name='officeHours'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('doctor.form.fields.officeHours')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('doctor.form.fields.officeHoursPlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Informations additionnelles */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('doctor.form.sections.additional')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='rating'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('doctor.form.fields.rating')}</FormLabel>
                    <FormControl>
                      <Input
                        type='number'
                        min='1'
                        max='5'
                        placeholder={t('doctor.form.fields.ratingPlaceholder')}
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='isPreferred'
                render={({ field }) => (
                  <FormItem className='flex flex-row items-start space-x-3 space-y-0'>
                    <FormControl>
                      <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} />
                    </FormControl>
                    <div className='space-y-1 leading-none'>
                      <FormLabel>{t('doctor.form.fields.isPreferred')}</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='notes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('doctor.form.fields.notes')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('doctor.form.fields.notesPlaceholder')}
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
            {t('doctor.form.buttons.cancel')}
          </Button>
          <Button type='submit' disabled={isLoading || !isDirty} className='min-w-[120px]'>
            {isLoading
              ? t('doctor.form.buttons.saving')
              : doctor
                ? t('doctor.form.buttons.update')
                : t('doctor.form.buttons.create')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
