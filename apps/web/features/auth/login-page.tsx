'use client';

import { useLoginWithPassword } from './use-login-with-password';
import { LoginWithGoogleButton } from '@/features/auth/login-with-google-button';
import { demoCredentials, isLocalDemoEnabled, patientDemoCredentials } from '@/lib/demo-auth';
import { useI18n } from '@/locales/client';
import { AtSymbolIcon, LockClosedIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@repo/ui/components/form';
import { Input } from '@repo/ui/components/input';
import { toast } from '@repo/ui/hooks/use-toast';
import { ArrowRightIcon, CheckCircle2Icon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = z.object({
  email: z.string().min(1, { message: 'Your email address is required.' }).email({
    message: 'Your email address is invalid.'
  }),
  password: z.string().min(1, { message: 'Your password is required.' }).min(8, {
    message: 'Your password must be at least 8 characters long.'
  })
});

type FormValues = z.infer<typeof formSchema>;

const demoAccounts = [
  {
    label: 'Clinic admin',
    description: 'Open the dashboard and clinical workspace',
    credentials: demoCredentials
  },
  {
    label: 'Patient portal',
    description: 'Open patient records and security views',
    credentials: patientDemoCredentials
  }
] as const;

export const LoginPage = () => {
  const t = useI18n();
  const loginMutation = useLoginWithPassword();
  const [showLocalDemo, setShowLocalDemo] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  useEffect(() => {
    setShowLocalDemo(isLocalDemoEnabled());
  }, []);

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
        description: error instanceof Error ? error.message : 'Unable to sign in.',
        variant: 'destructive'
      });
    }
  };

  const onSubmit = async (values: FormValues) => {
    await submitCredentials(values);
  };

  const signInWithDemo = async (credentials: FormValues) => {
    form.setValue('email', credentials.email, { shouldValidate: true });
    form.setValue('password', credentials.password, { shouldValidate: true });
    await submitCredentials(credentials);
  };

  return (
    <div className='medic-auth-form'>
      <div className='medic-auth-form-header'>
        <p>Welcome back</p>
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

      {showLocalDemo && (
        <div className='medic-demo-box'>
          <div className='medic-demo-title'>
            <CheckCircle2Icon aria-hidden='true' className='size-4' />
            <div>
              <h3>Local demo accounts</h3>
              <p>Password: Password123!</p>
            </div>
          </div>

          <div className='medic-demo-grid'>
            {demoAccounts.map((account) => (
              <button
                key={account.credentials.email}
                type='button'
                className='medic-demo-account'
                onClick={() => signInWithDemo(account.credentials)}
              >
                <strong>{account.label}</strong>
                <span>{account.credentials.email}</span>
                <small>{account.description}</small>
              </button>
            ))}
          </div>
        </div>
      )}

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
