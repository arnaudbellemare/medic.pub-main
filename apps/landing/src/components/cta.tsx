import { getAppUrl } from '@/lib/app-url';
import { getI18n } from '@/locales/server';
import { Button } from '@repo/ui/components/button';
import { H2, Small } from '@repo/ui/components/typography';

const CTA = async () => {
  const t = await getI18n();

  return (
    <div className='w-full bg-[#F0F5F6] rounded-2xl py-16 px-16 flex flex-col md:flex-row gap-10'>
      <div className='flex-1'>
        <H2>{t('cta.title')}</H2>
        <Small className='mt-5 text-muted-foreground'>{t('cta.description')}</Small>
      </div>
      <div className='flex-1 flex items-center gap-4 justify-center'>
        <a href={getAppUrl('/register')} target='_blank' rel='noopener noreferrer'>
          <Button size='lg' variant='secondary'>
            {t('cta.signUp')}
          </Button>
        </a>
        <a href={getAppUrl('/login')} target='_blank' rel='noopener noreferrer'>
          <Button size='lg' variant='outline'>
            {t('cta.login')}
          </Button>
        </a>
      </div>
    </div>
  );
};

export default CTA;
