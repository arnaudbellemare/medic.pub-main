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
import { H2, P } from '@repo/ui/components/typography';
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

export const LoginPage = () => {
  const t = useI18n();
  const loginMutation = useLoginWithPassword();
  const [showLocalDemo, setShowLocalDemo] = useState(false);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  useEffect(() => {
    setShowLocalDemo(isLocalDemoEnabled());
  }, []);

  const submitCredentials = async (values: z.infer<typeof formSchema>) => {
    try {
      const result = await loginMutation.mutateAsync({
        email: values.email,
        password: values.password
      });

      if (result.error) {
        return toast({
          title: t('common.error'),
          description: result.error.message as string,
          variant: 'destructive'
        });
      }
    } catch (error) {
      return toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : 'Unable to sign in. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    await submitCredentials(values);
  };

  const signInWithDemo = async (credentials: typeof demoCredentials) => {
    form.setValue('email', credentials.email, { shouldValidate: true });
    form.setValue('password', credentials.password, { shouldValidate: true });
    await submitCredentials(credentials);
  };

  return (
    <div className='mx-auto w-full max-w-md'>
      <Form {...form}>
        <div className='mb-7'>
          <H2 className='text-balance'>{t('login.title')}</H2>
          <P className='mt-3 text-muted-foreground text-pretty'>{t('login.subtitle')}</P>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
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
                    inputMode='email'
                    placeholder={t('login.emailPlaceholder')}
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
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            className='mt-4 w-full'
            type='submit'
            disabled={loginMutation.isPending}
            aria-busy={loginMutation.isPending}
          >
            {loginMutation.isPending ? t('login.submittingButton') : t('login.submitButton')}
            {!loginMutation.isPending && <ArrowRightIcon aria-hidden='true' className='size-4' />}
          </Button>
        </form>
      </Form>

      {showLocalDemo && (
        <div className='mt-4 rounded-lg border border-black/5 bg-white/70 p-3 shadow-sm'>
          <div className='flex items-start gap-3'>
            <CheckCircle2Icon aria-hidden='true' className='mt-0.5 size-4 text-green-600' />
            <div className='min-w-0 flex-1'>
              <div className='text-sm font-medium'>Local demo accounts</div>
              <div className='mt-1 text-xs text-muted-foreground'>
                Use these local-only accounts to test clinic and patient experiences.
              </div>
            </div>
          </div>
          <div className='mt-3 grid gap-2'>
            <Button
              type='button'
              variant='outline'
              className='w-full justify-between'
              disabled={loginMutation.isPending}
              onClick={() => signInWithDemo(demoCredentials)}
            >
              <span>Clinic admin</span>
              <span className='truncate text-xs font-normal text-muted-foreground'>{demoCredentials.email}</span>
            </Button>
            <Button
              type='button'
              variant='outline'
              className='w-full justify-between'
              disabled={loginMutation.isPending}
              onClick={() => signInWithDemo(patientDemoCredentials)}
            >
              <span>Patient portal</span>
              <span className='truncate text-xs font-normal text-muted-foreground'>{patientDemoCredentials.email}</span>
            </Button>
          </div>
        </div>
      )}

      <LoginWithGoogleButton className='mt-4 w-full' />

      <div className='mt-8 flex flex-col'>
        <P className='text-muted-foreground text-sm'>
          {t('login.noAccountText')}{' '}
          <Link href='/register' className='text-primary font-medium underline'>
            {t('login.createAccountLink')}
          </Link>
        </P>

        <P className='text-muted-foreground !mt-2 text-sm'>
          {t('login.forgotPasswordText')}{' '}
          <Link href='/forgot-password' className='text-primary font-medium underline'>
            {t('login.resetPasswordLink')}
          </Link>
        </P>
      </div>
    </div>
  );
};
