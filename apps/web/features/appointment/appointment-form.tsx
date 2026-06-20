'use client';

import { useAppointmentStatusOptions } from './use-appointment-status-options';
import { useAppointmentTypeOptions } from './use-appointment-type-options';
import { useDoctors } from '@/features/doctor/use-doctors';
import { useI18n } from '@/locales/client';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Appointment } from '@repo/database/schema';
import { insertAppointmentSchema } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = insertAppointmentSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

export const AppointmentForm = ({
  appointment,
  onSubmit
}: {
  appointment?: Appointment;
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const doctorsQuery = useDoctors();
  const appointmentTypeOptions = useAppointmentTypeOptions();
  const appointmentStatusOptions = useAppointmentStatusOptions();

  const submit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...appointment,
      type: appointment?.type || 'ROUTINE_CHECKUP',
      status: appointment?.status || 'SCHEDULED',
      title: appointment?.title ?? '',
      description: appointment?.description ?? '',
      location: appointment?.location ?? '',
      notes: appointment?.notes ?? '',
      virtualMeetingLink: appointment?.virtualMeetingLink ?? '',
      startDate: appointment?.startDate || new Date().toISOString(),
      endDate: appointment?.endDate || new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 heure plus tard par défaut
      doctorId: appointment?.doctorId ?? undefined
    }
  });

  const { isDirty } = form.formState;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-6'>
          {/* Informations de base */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('appointment.form.sections.basic')}</h3>
            <FormField
              control={form.control}
              name='title'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('appointment.form.fields.title')} <span className='text-red-500'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('appointment.form.fields.titlePlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='type'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('appointment.form.fields.type')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'ROUTINE_CHECKUP'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('appointment.form.fields.typePlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {appointmentTypeOptions.map((option) => (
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
                      {t('appointment.form.fields.status')} <span className='text-red-500'>*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value || 'SCHEDULED'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('appointment.form.fields.statusPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {appointmentStatusOptions.map((option) => (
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
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('appointment.form.fields.description')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('appointment.form.fields.descriptionPlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Date et heure */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('appointment.form.sections.dateTime')}</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='startDate'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('appointment.form.fields.startDate')} <span className='text-red-500'>*</span>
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
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='endDate'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('appointment.form.fields.endDate')} <span className='text-red-500'>*</span>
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
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Docteur et lieu */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('appointment.form.sections.doctorLocation')}</h3>
            <FormField
              control={form.control}
              name='doctorId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('appointment.form.fields.doctor')}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || ''}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('appointment.form.fields.doctorPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {doctorsQuery.data?.map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          {doctor.firstName} {doctor.lastName} - {doctor.specialty}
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
              name='location'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('appointment.form.fields.location')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('appointment.form.fields.locationPlaceholder')}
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
              name='virtualMeetingLink'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('appointment.form.fields.virtualMeeting')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('appointment.form.fields.virtualMeetingPlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Notes */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold'>{t('appointment.form.sections.notes')}</h3>
            <FormField
              control={form.control}
              name='notes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('appointment.form.fields.notes')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('appointment.form.fields.notesPlaceholder')}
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
            {t('appointment.form.buttons.cancel')}
          </Button>
          <Button type='submit' disabled={isLoading || !isDirty} className='min-w-[120px]'>
            {isLoading
              ? t('appointment.form.buttons.saving')
              : appointment
                ? t('appointment.form.buttons.update')
                : t('appointment.form.buttons.create')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
