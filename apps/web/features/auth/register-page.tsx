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
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const formSchema = z
  .object({
    name: z
      .string()
      .min(1, {
        message: 'Your name is required.'
      })
      .min(2, {
        message: 'Your name must contain at least 2 characters.'
      }),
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
      }),
    confirmPassword: z
      .string()
      .min(1, {
        message: 'Password confirmation is required.'
      })
      .min(8, {
        message: 'Your password must be at least 8 characters long.'
      })
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword']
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

  const onSubmit = async (values: FormValues) => {
    try {
      await registerMutation.mutateAsync(values);
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : 'Unable to create your account.',
        variant: 'destructive'
      });
    }
  };

  return (
    <div>
      <div className='mb-7'>
        <p className='text-sm font-medium text-[#6f756f]'>Create your workspace</p>
        <h2 className='mt-2 text-3xl font-semibold tracking-[-0.02em] text-[#1f2420]'>{t('register.title')}</h2>
        <p className='mt-3 text-sm leading-6 text-[#676d67]'>{t('register.subtitle')}</p>
      </div>

      <Form {...form}>
        <form className='grid gap-4' onSubmit={form.handleSubmit(onSubmit)}>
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
                    autoComplete='new-password'
                    placeholder={t('register.passwordPlaceholder')}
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
            disabled={registerMutation.isPending}
            aria-busy={registerMutation.isPending}
          >
            {registerMutation.isPending ? t('register.submittingButton') : t('register.submitButton')}
          </Button>
        </form>
      </Form>

      <LoginWithGoogleButton className='mt-3 h-11 w-full border-[#d8d2c7] bg-white text-[#1f2420] hover:bg-[#f4f1eb]' />

      <p className='mt-6 text-sm text-[#676d67]'>
        {t('register.hasAccountText')}{' '}
        <Link href='/login' className='font-medium text-[#1f2420] underline underline-offset-4'>
          {t('register.signInLink')}
        </Link>
      </p>
    </div>
  );
};
