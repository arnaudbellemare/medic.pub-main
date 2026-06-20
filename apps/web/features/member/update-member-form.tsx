'use client';

import { clinicRoleAccessPresets } from './clinic-role-access';
import { useAccessLevelOptions } from './use-access-level-options';
import { useClinicRoleOptions } from './use-clinic-role-options';
import { useRelationTypeOptions } from './use-relation-type-options';
import { useI18n } from '@/locales/client';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Member } from '@repo/database/schema';
import type { ClinicRole } from '@repo/database/schema';
import { accessLevelEnum, clinicRoleEnum, relationTypeEnum } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/select';
import { cn } from '@repo/ui/lib/utils';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const updateMemberFormSchema = z.object({
  id: z.string().uuid(),
  clinicRole: z.enum(clinicRoleEnum.enumValues),
  documentAccessLevel: z.enum(accessLevelEnum.enumValues),
  doctorAccessLevel: z.enum(accessLevelEnum.enumValues),
  diagnosisAccessLevel: z.enum(accessLevelEnum.enumValues),
  appointmentAccessLevel: z.enum(accessLevelEnum.enumValues),
  profileAccessLevel: z.enum(accessLevelEnum.enumValues),
  historyAccessLevel: z.enum(accessLevelEnum.enumValues),
  memberAccessLevel: z.enum(accessLevelEnum.enumValues),
  relationType: z.enum(relationTypeEnum.enumValues)
});

export const UpdateMemberForm = ({
  member,
  onSubmit
}: {
  member: Member;
  onSubmit: (values: z.infer<typeof updateMemberFormSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const relationTypeOptions = useRelationTypeOptions();
  const clinicRoleOptions = useClinicRoleOptions();
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const accessLevelOptions = useAccessLevelOptions();

  const submit = async (values: z.infer<typeof updateMemberFormSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof updateMemberFormSchema>>({
    resolver: zodResolver(updateMemberFormSchema),
    defaultValues: {
      id: member.id,
      clinicRole: member.clinicRole ?? 'PATIENT',
      documentAccessLevel: member.documentAccessLevel,
      doctorAccessLevel: member.doctorAccessLevel,
      diagnosisAccessLevel: member.diagnosisAccessLevel,
      appointmentAccessLevel: member.appointmentAccessLevel,
      profileAccessLevel: member.profileAccessLevel,
      historyAccessLevel: member.historyAccessLevel,
      memberAccessLevel: member.memberAccessLevel,
      relationType: member.relationType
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
            {isLoading ? t('member.form.buttons.sending') : t('member.form.buttons.update')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
