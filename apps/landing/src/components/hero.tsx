import { Container } from './container';
import getAppUrl from '@/lib/app-url';
import { Button } from '@repo/ui/components/button';
import { H1 } from '@repo/ui/components/typography';
import Image from 'next/image';

const Separator = () => {
  return (
    <svg className='w-full' width='488' height='35' viewBox='0 0 488 35' fill='none' xmlns='http://www.w3.org/2000/svg'>
      <path
        d='M4.88867 30.5259C74.5193 10.9057 267.802 -16.5626 483.889 30.5259'
        stroke='#3A9FAA'
        strokeWidth='8'
        strokeLinecap='round'
      />
    </svg>
  );
};

const Hero = ({ title, description, buttonText }: { title: string; description: string; buttonText: string }) => {
  return (
    <div className='flex mt-5 mb-10 flex-col md:flex-row'>
      <Container className='pt-0'>
        <div className='md:w-1/2 flex flex-col gap-4'>
          <H1 className='md:!text-6xl tracking-wide'>{title}</H1>
          <Separator />
          <p className='text-lg text-gray-500 mt-4'>{description}</p>

          <div className='flex items-center gap-4'>
            <a href={getAppUrl()} target='_blank' rel='noopener noreferrer'>
              <Button size={'lg'} variant='secondary'>
                {buttonText}
              </Button>
            </a>
          </div>
        </div>
      </Container>
      <Image
        src='/hero.png'
        alt='Hero'
        width={1000}
        height={1000}
        className='md:w-2xl w-full md:max-w-1/2 md:absolute right-0'
      />
    </div>
  );
};

export default Hero;
