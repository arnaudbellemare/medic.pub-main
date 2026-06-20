import { getI18n } from '@/locales/server';
import { H2 } from '@repo/ui/components/typography';
import Image from 'next/image';

const Checklist = async () => {
  const t = await getI18n();

  const items = [
    t('checklist.item1'),
    t('checklist.item2'),
    t('checklist.item3'),
    t('checklist.item4'),
    t('checklist.item5')
  ];

  return (
    <div className='flex items-center justify-between gap-4 flex-col md:flex-row'>
      <div>
        <H2>{t('checklist.title')}</H2>

        <div className='flex flex-col gap-4 mt-10'>
          {items.map((item) => (
            <div key={item} className='flex items-center gap-4'>
              <svg
                width='32'
                height='32'
                viewBox='0 0 32 32'
                className='text-primary'
                xmlns='http://www.w3.org/2000/svg'
              >
                <path
                  d='M16 0C24.8366 0 32 7.16344 32 16C32 24.8366 24.8366 32 16 32C7.16344 32 0 24.8366 0 16C0 7.16344 7.16344 0 16 0ZM14.8857 17.792L11.5693 14.6357L10.8799 15.3594L10.1904 16.084L14.2246 19.9238L14.9424 20.6074L15.6318 19.8955L21.8379 13.4961L20.4023 12.1035L14.8857 17.792Z'
                  fill='#48B6C1'
                />
              </svg>

              {item}
            </div>
          ))}
        </div>
      </div>

      <Image src='/checklist.png' alt='Checklist' width={500} height={500} />
    </div>
  );
};

export default Checklist;
