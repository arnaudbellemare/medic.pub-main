import { resend } from './resend';
import { getTrustedOrigins } from './http-origins';
import env from '../env';
import { stripe } from '@better-auth/stripe';
import { db } from '@repo/database';
import { renderResetPasswordEmail, renderVerificationEmail, renderWelcomeEmail } from '@repo/email';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin, openAPI } from 'better-auth/plugins';
import Stripe from 'stripe';

const stripeClient = new Stripe(env.STRIPE_SECRET_KEY);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg'
  }),
  user: {
    additionalFields: {
      selectedProfileId: {
        type: 'string',
        required: false,
        defaultValue: null
      }
    }
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url, token }, request) => {
      const email = user?.email || '';
      const name = user?.name || '';
      await resend.emails.send({
        from: `Medic.pub <${env.RESEND_FROM_EMAIL ?? 'no-reply@medic.pub'}>`,
        to: email,
        subject: `Reset Password for ${name}`,
        html: renderResetPasswordEmail({ name, url })
      });
    }
  },
  trustedOrigins: getTrustedOrigins(),
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET
    }
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url, token }, request) => {
      const email = user?.email || '';
      const name = user?.name || '';
      const urlObj = new URL(url);
      urlObj.searchParams.set('callbackURL', `${env.NEXT_PUBLIC_APP_URL}/onboarding`);
      url = urlObj.toString();
      await resend.emails.send({
        from: `Medic.pub <${env.RESEND_FROM_EMAIL ?? 'no-reply@medic.pub'}>`,
        to: email,
        subject: `Welcome to Medic.pub ${name}!`,
        html: renderVerificationEmail({ name, url })
      });
    },
    autoSignInAfterVerification: true,
    onEmailVerification: async (user: { email: string; name?: string | null }) => {
      const email = user.email;
      const name = user.name || '';
      await resend.emails.send({
        from: `Medic.pub <${env.RESEND_FROM_EMAIL ?? 'no-reply@medic.pub'}>`,
        to: email,
        subject: `Welcome to Medic.pub ${name}!`,
        html: renderWelcomeEmail({ name, url: `${env.NEXT_PUBLIC_APP_URL}/onboarding` })
      });
    }
  },
  basePath: '/auth',
  plugins: [
    stripe({
      stripeClient: stripeClient as unknown as Parameters<typeof stripe>[0]['stripeClient'],
      stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET ?? '',
      createCustomerOnSignUp: true
    }),
    admin(),
    openAPI()
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          if (!user.emailVerified || !user.email) {
            return;
          }

          const email = user.email;
          const name = user.name || '';
          await resend.emails.send({
            from: `Medic.pub <${env.RESEND_FROM_EMAIL ?? 'no-reply@medic.pub'}>`,
            to: email,
            subject: `Welcome to Medic.pub ${name}!`,
            html: renderWelcomeEmail({ name, url: `${env.NEXT_PUBLIC_APP_URL}/onboarding` })
          });
        }
      }
    }
  }
});
