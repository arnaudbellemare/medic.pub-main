'use client';

import { ProfileAvatar } from './profile-avatar';
import { UploadFileInput } from '@/components/upload-file-input';
import { useFileByKey } from '@/hooks/use-file-by-key';
import { useI18n } from '@/locales/client';
import {
  AtSymbolIcon,
  CheckCircleIcon,
  HomeIcon,
  PhoneIcon,
  UserGroupIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Profile } from '@repo/database/schema';
import { insertProfileSchema } from '@repo/database/schema';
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

const formSchema = insertProfileSchema
  .omit({
    id: true,
    organizationId: true,
    clinicId: true,
    createdAt: true,
    updatedAt: true,
    deletedAt: true
  })
  .extend({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email(),
    dateOfBirth: z.string().min(1),
    gender: z.string().min(1)
  });

export const ProfileForm = ({
  profile,
  onSubmit
}: {
  profile?: Profile;
  onSubmit: (values: z.infer<typeof formSchema>) => Promise<void>;
}) => {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const [fileKey, setFileKey] = useState<string | undefined>(profile?.imagePath ?? undefined);
  const fileQuery = useFileByKey(fileKey);

  const submit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    await onSubmit(values);
    form.reset(values);
    setIsLoading(false);
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: profile?.firstName || '',
      lastName: profile?.lastName || '',
      email: profile?.email || '',
      dateOfBirth: profile?.dateOfBirth || '',
      address: profile?.address || '',
      phoneNumber: profile?.phoneNumber || '',
      notes: profile?.notes || '',
      gender: profile?.gender || '',
      imagePath: profile?.imagePath
    }
  });

  const { isDirty } = form.formState;

  useEffect(() => {
    if (profile) {
      form.reset({
        firstName: profile?.firstName || '',
        lastName: profile?.lastName || '',
        email: profile?.email || '',
        dateOfBirth: profile?.dateOfBirth || '',
        address: profile?.address || '',
        phoneNumber: profile?.phoneNumber || '',
        notes: profile?.notes || '',
        gender: profile?.gender || '',
        imagePath: profile?.imagePath
      });
    }
  }, [profile, form]);

  useEffect(() => {
    if (profile?.imagePath) {
      setFileKey(profile.imagePath);
    }
  }, [profile?.imagePath]);

  useEffect(() => {
    const imagePath = form.watch('imagePath');
    if (imagePath) {
      setFileKey(imagePath);
    }
  }, [form.watch('imagePath')]);

  // Fonction pour afficher la prévisualisation de l'avatar
  const renderAvatarPreview = () => {
    const fileData = fileQuery.data;
    if (!fileData) return null;

    if (fileData.contentType.startsWith('image/')) {
      return <ProfileAvatar size='xl' profile={{ ...profile, imagePath: fileData.url } as Profile} />;
    } else {
      return (
        <div className='p-4 border rounded bg-gray-50 text-center'>
          <p className='text-sm text-gray-600'>Format d'image invalide</p>
        </div>
      );
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-8'>
        <div className='space-y-3'>
          {/* Section Avatar */}
          <div className='flex-col items-center space-y-4 mb-8 hidden'>
            {fileQuery.isFetching && (
              <div className='flex justify-center py-4'>
                <LoadingSpinner />
              </div>
            )}

            {fileQuery.data && renderAvatarPreview()}

            <FormField
              control={form.control}
              name='imagePath'
              render={({ field }) => (
                <FormItem className='text-center'>
                  <FormLabel>Avatar</FormLabel>
                  <FormControl>
                    <UploadFileInput accept='image/*' setKey={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
            <div>
              <div className='space-y-6'>
                <FormField
                  control={form.control}
                  name='firstName'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('profile.form.fields.firstName')} <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          Icon={UserIcon}
                          placeholder={t('profile.form.fields.firstNamePlaceholder')}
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
                  name='lastName'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('profile.form.fields.lastName')} <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          Icon={UserGroupIcon}
                          placeholder={t('profile.form.fields.lastNamePlaceholder')}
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
                  name='email'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('profile.form.fields.email')} <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          Icon={AtSymbolIcon}
                          placeholder={t('profile.form.fields.emailPlaceholder')}
                          type='email'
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
                  name='dateOfBirth'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('profile.form.fields.dateOfBirth')} <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='date'
                          max={new Date().toISOString().split('T')[0]}
                          min={
                            new Date(new Date().setFullYear(new Date().getFullYear() - 100)).toISOString().split('T')[0]
                          }
                          placeholder='MM/DD/YYYY'
                          {...field}
                          className='w-full'
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div>
              <div className='space-y-6'>
                <FormField
                  control={form.control}
                  name='gender'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('profile.form.fields.gender')} <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <SelectTrigger className='w-full'>
                            <SelectValue placeholder={t('profile.form.fields.genderPlaceholder')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value='male'>{t('profile.form.genderOptions.male')}</SelectItem>
                            <SelectItem value='female'>{t('profile.form.genderOptions.female')}</SelectItem>
                            <SelectItem value='other'>{t('profile.form.genderOptions.other')}</SelectItem>
                            <SelectItem value='prefer_not_to_say'>
                              {t('profile.form.genderOptions.preferNotToSay')}
                            </SelectItem>
                          </SelectContent>
                        </Select>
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
                      <FormLabel>{t('profile.form.fields.address')}</FormLabel>
                      <FormControl>
                        <Input
                          Icon={HomeIcon}
                          placeholder={t('profile.form.fields.addressPlaceholder')}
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
                  name='phoneNumber'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('profile.form.fields.phoneNumber')}</FormLabel>
                      <FormControl>
                        <Input
                          Icon={PhoneIcon}
                          placeholder={t('profile.form.fields.phoneNumberPlaceholder')}
                          {...field}
                          className='w-full'
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>

          <FormField
            control={form.control}
            name='notes'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('profile.form.fields.notes')}</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    className='min-h-[120px] w-full resize-none rounded-md bg-white p-3'
                    placeholder={t('profile.form.fields.notesPlaceholder')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className='flex flex-col gap-4 md:flex-row md:justify-center'>
          <Button type='button' variant={'outline'} className='flex-1' onClick={() => router.back()}>
            {t('profile.form.buttons.goBack')}
          </Button>
          <Button type='submit' variant={'default'} className='flex-1 md:flex-[2]' disabled={isLoading || !isDirty}>
            <CheckCircleIcon className='mr-1 h-4 w-4' />
            {isLoading
              ? t('profile.form.buttons.saving')
              : profile
                ? t('profile.form.buttons.update')
                : t('profile.form.buttons.create')}
          </Button>
        </div>
      </form>
    </Form>
  );
};
