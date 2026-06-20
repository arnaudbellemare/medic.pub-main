import { MedicalDataLayout } from '@/components/medical-data-layout';
import type { ReactNode } from 'react';

const RootLayout = ({ children }: { children: ReactNode }) => {
  return <MedicalDataLayout>{children}</MedicalDataLayout>;
};

export default RootLayout;
