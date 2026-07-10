'use client';

import { useLoginWithPassword } from './use-login-with-password';
import { LoginWithGoogleButton } from '@/features/auth/login-with-google-button';
import { useI18n } from '@/locales/client';
import { AtSymbolIcon, LockClosedIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { toast } from '@repo/ui/hooks/use-toast';
import { ArrowRightIcon } from 'lucide-react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

type FormValues = {
  email: string;
  password: string;
};

export const LoginPage = () => {
  const t = useI18n();
  const loginMutation = useLoginWithPassword();

  const formSchema = z.object({
    email: z.string().min(1, { message: t('login.validation.emailRequired') }).email({
      message: t('login.validation.emailInvalid')
    }),
    password: z.string().min(1, { message: t('login.validation.passwordRequired') }).min(8, {
      message: t('login.validation.passwordMin')
    })
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const submitCredentials = async (values: FormValues) => {
    try {
      const result = await loginMutation.mutateAsync(values);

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
        description: error instanceof Error ? error.message : t('login.genericError'),
        variant: 'destructive'
      });
    }
  };

  const onSubmit = async (values: FormValues) => {
    await submitCredentials(values);
  };

  return (
    <div className='medic-auth-form'>
      <div className='medic-auth-form-header'>
        <p>{t('login.welcomeBack')}</p>
        <h2>{t('login.title')}</h2>
        <span>{t('login.subtitle')}</span>
      </div>

      <Form {...form}>
        <form className='medic-auth-fields' onSubmit={form.handleSubmit(onSubmit)}>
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
                    placeholder={t('login.emailPlaceholder')}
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
            name='password'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('common.password')}</FormLabel>
                <FormControl>
                  <Input
                    Icon={LockClosedIcon}
                    type='password'
                    autoComplete='current-password'
                    placeholder={t('login.passwordPlaceholder')}
                    className='medic-auth-input'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            className='medic-auth-submit'
            type='submit'
            disabled={loginMutation.isPending}
            aria-busy={loginMutation.isPending}
          >
            {loginMutation.isPending ? t('login.submittingButton') : t('login.submitButton')}
            {!loginMutation.isPending && <ArrowRightIcon aria-hidden='true' className='size-4' />}
          </Button>
        </form>
      </Form>

      <LoginWithGoogleButton className='medic-google-button' />

      <div className='medic-auth-links'>
        <p>
          {t('login.noAccountText')} <Link href='/register'>{t('login.createAccountLink')}</Link>
        </p>
        <p>
          {t('login.forgotPasswordText')} <Link href='/forgot-password'>{t('login.resetPasswordLink')}</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
