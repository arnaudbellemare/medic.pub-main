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
  email: z
    .string()
    .min(1, {
      message: 'Your email address is required.'
    })
    .email({
      message: 'Your email address is invalid.'
    }),
  password: z
    .string()
    .min(1, {
      message: 'Your password is required.'
    })
    .min(8, {
      message: 'Your password must be at least 8 characters long.'
    })
});

type FormValues = z.infer<typeof formSchema>;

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

      if (result.error) {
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
    <div>
      <div className='mb-7'>
        <p className='text-sm font-medium text-[#6f756f]'>Welcome back</p>
        <h2 className='mt-2 text-3xl font-semibold tracking-[-0.02em] text-[#1f2420]'>{t('login.title')}</h2>
        <p className='mt-3 text-sm leading-6 text-[#676d67]'>{t('login.subtitle')}</p>
      </div>

      <Form {...form}>
        <form className='grid gap-4' onSubmit={form.handleSubmit(onSubmit)}>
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
                    className='h-11 border-[#d8d2c7] bg-[#fbfaf7]'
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
                    className='h-11 border-[#d8d2c7] bg-[#fbfaf7]'
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            className='mt-2 h-11 w-full bg-[#1f2420] text-white hover:bg-[#353a35]'
            type='submit'
            disabled={loginMutation.isPending}
            aria-busy={loginMutation.isPending}
          >
            {loginMutation.isPending ? t('login.submittingButton') : t('login.submitButton')}
            {!loginMutation.isPending && <ArrowRightIcon aria-hidden='true' className='size-4' />}
          </Button>
        </form>
      </Form>

      <LoginWithGoogleButton className='mt-3 h-11 w-full border-[#d8d2c7] bg-white text-[#1f2420] hover:bg-[#f4f1eb]' />

      {showLocalDemo && (
        <div className='mt-4 rounded-xl border border-[#e7e3db] bg-[#fbfaf7] p-4'>
          <div className='flex items-start gap-3'>
            <CheckCircle2Icon aria-hidden='true' className='mt-0.5 size-4 text-[#4f6a46]' />
            <div>
              <p className='text-sm font-semibold text-[#1f2420]'>Local demo accounts</p>
              <p className='mt-1 text-xs leading-5 text-[#676d67]'>Test the clinic and patient experiences quickly.</p>
            </div>
          </div>

          <div className='mt-3 grid gap-2 sm:grid-cols-2'>
            <Button
              type='button'
              variant='outline'
              className='h-auto justify-start border-[#d8d2c7] bg-white px-3 py-2 text-left hover:bg-[#f4f1eb]'
              disabled={loginMutation.isPending}
              onClick={() => signInWithDemo(demoCredentials)}
            >
              <span>
                <span className='block text-sm font-medium'>Clinic admin</span>
                <span className='block text-xs text-[#676d67]'>{demoCredentials.email}</span>
              </span>
            </Button>
            <Button
              type='button'
              variant='outline'
              className='h-auto justify-start border-[#d8d2c7] bg-white px-3 py-2 text-left hover:bg-[#f4f1eb]'
              disabled={loginMutation.isPending}
              onClick={() => signInWithDemo(patientDemoCredentials)}
            >
              <span>
                <span className='block text-sm font-medium'>Patient portal</span>
                <span className='block text-xs text-[#676d67]'>{patientDemoCredentials.email}</span>
              </span>
            </Button>
          </div>
        </div>
      )}

      <div className='mt-6 space-y-2 text-sm text-[#676d67]'>
        <p>
          {t('login.noAccountText')}{' '}
          <Link href='/register' className='font-medium text-[#1f2420] underline underline-offset-4'>
            {t('login.createAccountLink')}
          </Link>
        </p>
        <p>
          {t('login.forgotPasswordText')}{' '}
          <Link href='/forgot-password' className='font-medium text-[#1f2420] underline underline-offset-4'>
            {t('login.resetPasswordLink')}
          </Link>
        </p>
      </div>
    </div>
  );
};
