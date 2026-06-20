'use client';

import { Badge } from '@repo/ui/components/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import { H2 } from '@repo/ui/components/typography';
import { ArrowLeftRight, Building2, CircleDollarSign, DatabaseZap, FileClock } from 'lucide-react';

const ownershipRows = [
  ['Patient identity', 'Medic.pub', 'Odoo receives billing identity snapshot'],
  ['Admissions', 'Medic.pub first', 'Odoo can receive admission/billing event'],
  ['Clinical records', 'Medic.pub', 'Never owned by Odoo'],
  ['Invoices', 'Odoo later', 'Medic.pub shows invoice status and patient copy'],
  ['Stock', 'Shared later', 'Medic.pub owns clinical deduction, Odoo owns purchase accounting'],
  ['Purchases/payroll', 'Odoo', 'Out of current clinical MVP']
];

const syncPhases = [
  { title: 'Phase 0', detail: 'Manual billing export and invoice status import', status: 'Current planning' },
  { title: 'Phase 1', detail: 'One-way patient/admission/billing event push to Odoo', status: 'After MVP' },
  { title: 'Phase 2', detail: 'Odoo invoice status and payment reference back to portal', status: 'Pilot' },
  { title: 'Phase 3', detail: 'Bidirectional stock/purchase sync with conflict logs', status: 'Later' }
];

export const BillingOdooPlanPage = () => {
  return (
    <div className='space-y-6'>
      <div>
        <H2>Billing and Odoo planning</H2>
        <p className='mt-2 text-sm text-muted-foreground'>
          Billing is planned around ownership, sync logs, and conflict handling before any production integration.
        </p>
      </div>

      <div className='grid gap-4 md:grid-cols-4'>
        <Card className='rounded-lg shadow-none'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-sm'>
              <CircleDollarSign className='h-4 w-4' />
              Billing MVP
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Invoice visibility and payment state in patient portal.
          </CardContent>
        </Card>
        <Card className='rounded-lg shadow-none'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-sm'>
              <Building2 className='h-4 w-4' />
              Odoo owner
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Accounting, purchases, payroll, and final invoice ledger.
          </CardContent>
        </Card>
        <Card className='rounded-lg shadow-none'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-sm'>
              <DatabaseZap className='h-4 w-4' />
              App owner
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Clinical context, admissions, documents, and patient access.
          </CardContent>
        </Card>
        <Card className='rounded-lg shadow-none'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-sm'>
              <FileClock className='h-4 w-4' />
              Evidence
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Every sync event needs retry, failure reason, and audit log.
          </CardContent>
        </Card>
      </div>

      <section className='rounded-lg border bg-white'>
        <div className='border-b p-4 font-medium'>Record ownership</div>
        <div className='divide-y'>
          {ownershipRows.map(([recordType, owner, note]) => (
            <div key={recordType} className='grid gap-2 p-4 text-sm md:grid-cols-[180px_160px_1fr]'>
              <span className='font-medium'>{recordType}</span>
              <Badge variant='outline'>{owner}</Badge>
              <span className='text-muted-foreground'>{note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className='rounded-lg border bg-white'>
        <div className='flex items-center gap-2 border-b p-4 font-medium'>
          <ArrowLeftRight className='h-4 w-4' />
          Sync phases
        </div>
        <div className='grid gap-4 p-4 lg:grid-cols-4'>
          {syncPhases.map((phase) => (
            <div key={phase.title} className='rounded-lg border p-4'>
              <div className='flex items-center justify-between gap-2'>
                <span className='font-medium'>{phase.title}</span>
                <Badge variant='secondary'>{phase.status}</Badge>
              </div>
              <p className='mt-3 text-sm text-muted-foreground'>{phase.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
