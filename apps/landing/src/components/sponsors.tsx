import { getI18n } from '@/locales/server';
import { H2 } from '@repo/ui/components/typography';

const Sponsors = async () => {
  const t = await getI18n();

  return (
    <>
      <H2 className='text-center hidden'>{t('sponsors.title')}</H2>
    </>
  );
};

export default Sponsors;
