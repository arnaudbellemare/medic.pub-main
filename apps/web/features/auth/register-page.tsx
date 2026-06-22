'use client';

import { useRegister } from './use-register';
import { LoginWithGoogleButton } from '@/features/auth/login-with-google-button';
import { useI18n } from '@/locales/client';
import { AtSymbolIcon, LockClosedIcon, UserIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { toast } from '@repo/ui/hooks/use-toast';
import { ArrowRightIcon } from 'lucide-react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = z
  .object({
    name: z.string().min(1, { message: 'Your name is required.' }).min(2, {
      message: 'Your name must be at least 2 characters long.'
    }),
    email: z.string().min(1, { message: 'Your email address is required.' }).email({
      message: 'Your email address is invalid.'
    }),
    password: z.string().min(1, { message: 'Your password is required.' }).min(8, {
      message: 'Your password must be at least 8 characters long.'
    }),
    confirmPassword: z.string().min(1, { message: 'Please confirm your password.' }).min(8, {
      message: 'Your password must be at least 8 characters long.'
    })
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.'
  });

type FormValues = z.infer<typeof formSchema>;

export const RegisterPage = () => {
  const t = useI18n();
  const registerMutation = useRegister();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: ''
    }
  });

  const onSubmit = async ({ confirmPassword: _confirmPassword, ...values }: FormValues) => {
    try {
      const result = await registerMutation.mutateAsync(values);

      if (result?.error) {
        toast({
          title: t('common.error'),
          description: result.error.message as string,
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : 'Unable to create account.',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className='medic-auth-form'>
      <div className='medic-auth-form-header'>
        <p>Start your workspace</p>
        <h2>{t('register.title')}</h2>
        <span>{t('register.subtitle')}</span>
      </div>

      <Form {...form}>
        <form className='medic-auth-fields' onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('register.nameLabel')}</FormLabel>
                <FormControl>
                  <Input
                    Icon={UserIcon}
                    autoComplete='name'
                    placeholder={t('register.namePlaceholder')}
                    className='medic-auth-input'
                    {...field}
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
                <FormLabel>{t('common.email')}</FormLabel>
                <FormControl>
                  <Input
                    Icon={AtSymbolIcon}
                    type='email'
                    autoComplete='email'
                    placeholder={t('register.emailPlaceholder')}
                    className='medic-auth-input'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className='medic-auth-two-col'>
            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('common.password')}</FormLabel>
                  <FormControl>
                    <Input
                      Icon={LockClosedIcon}
                      type='password'
                      autoComplete='new-password'
                      placeholder={t('register.passwordPlaceholder')}
                      className='medic-auth-input'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='confirmPassword'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('common.confirmPassword')}</FormLabel>
                  <FormControl>
                    <Input
                      Icon={LockClosedIcon}
                      type='password'
                      autoComplete='new-password'
                      placeholder={t('register.confirmPasswordPlaceholder')}
                      className='medic-auth-input'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Button
            className='medic-auth-submit'
            type='submit'
            disabled={registerMutation.isPending}
            aria-busy={registerMutation.isPending}
          >
            {registerMutation.isPending ? t('register.submittingButton') : t('register.submitButton')}
            {!registerMutation.isPending && <ArrowRightIcon aria-hidden='true' className='size-4' />}
          </Button>
        </form>
      </Form>

      <LoginWithGoogleButton className='medic-google-button' />

      <p className='medic-auth-links'>
        {t('register.hasAccountText')} <Link href='/login'>{t('register.signInLink')}</Link>
      </p>
    </div>
  );
};

export default RegisterPage;
