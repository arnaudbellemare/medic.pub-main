'use client';

import { clinicRoleAccessPresets } from './clinic-role-access';
import { useAccessLevelOptions } from './use-access-level-options';
import { useClinicRoleOptions } from './use-clinic-role-options';
import { useRelationTypeOptions } from './use-relation-type-options';
import { useI18n } from '@/locales/client';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertInvitationSchema } from '@repo/database/schema';
import type { ClinicRole } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { cn } from '@repo/ui/lib/utils';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const invitationFormSchema = insertInvitationSchema.omit({
  id: true,
  invitedBy: true,
  invitedAt: true,
  token: true,
  profileId: true,
  organizationId: true,
  clinicId: true,
  accessGrantedAt: true,
  expiresAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

export const InvitationForm = ({
  onSubmit
}: {
  onSubmit: (values: z.infer<typeof invitationFormSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const relationTypeOptions = useRelationTypeOptions();
  const clinicRoleOptions = useClinicRoleOptions();
  const accessLevelOptions = useAccessLevelOptions();

  const submit = async (values: z.infer<typeof invitationFormSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset();
    setIsLoading(false);
    router.push('/members');
  };

  const form = useForm<z.infer<typeof invitationFormSchema>>({
    resolver: zodResolver(invitationFormSchema),
    values: {
      email: '',
      clinicRole: 'PATIENT',
      documentAccessLevel: 'READ',
      doctorAccessLevel: 'READ',
      diagnosisAccessLevel: 'READ',
      appointmentAccessLevel: 'READ',
      profileAccessLevel: 'READ',
      historyAccessLevel: 'READ',
      memberAccessLevel: 'NONE',
      relationType: 'OTHER'
    }
  });

  const watchedClinicRole = form.watch('clinicRole');

  useEffect(() => {
    if (watchedClinicRole) {
      const preset = clinicRoleAccessPresets[watchedClinicRole as ClinicRole];

      for (const [key, value] of Object.entries(preset)) {
        form.setValue(key as keyof typeof preset, value);
      }
    }
  }, [watchedClinicRole, form]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-3'>
          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('member.form.fields.email')} <span className='text-red-500'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    required
                    placeholder={t('member.form.fields.emailPlaceholder')}
                    {...field}
                    className='w-full'
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='relationType'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('member.form.fields.relation')}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('member.form.fields.relationPlaceholder')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {relationTypeOptions.map((option) => (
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
            name='clinicRole'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('member.form.fields.clinicRole')}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('member.form.fields.clinicRolePlaceholder')} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {clinicRoleOptions.map((option) => (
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

          <Button
            type='button'
            variant='outline'
            className='w-full my-4'
            size='sm'
            onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
          >
            {showAdvancedOptions ? t('member.form.buttons.hideAdvanced') : t('member.form.buttons.showAdvanced')}

            {showAdvancedOptions ? <ChevronUpIcon className='w-4 h-4' /> : <ChevronDownIcon className='w-4 h-4' />}
          </Button>

          <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', showAdvancedOptions ? 'grid' : 'hidden')}>
            <FormField
              control={form.control}
              name='documentAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.documentAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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
              name='doctorAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.doctorAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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
              name='diagnosisAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.diagnosisAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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
              name='appointmentAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.appointmentAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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
              name='profileAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.profileAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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
              name='historyAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.historyAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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
              name='memberAccessLevel'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('member.form.fields.memberAccessLevel')}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('member.form.fields.accessLevelPlaceholder')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accessLevelOptions.map((option) => (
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

        <div className='flex gap-2 flex-col md:flex-row'>
          <Button type='button' variant='outline' className='w-full md:flex-1' onClick={() => router.back()}>
            {t('member.form.buttons.cancel')}
          </Button>
          <Button type='submit' className='w-full md:flex-[2]' disabled={isLoading}>
            {isLoading ? t('member.form.buttons.sending') : t('member.form.buttons.sendInvitation')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
