'use client';

import { Building2, HeartPulse, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';

const productLines = [
  {
    name: 'Hospitals',
    eyebrow: 'Hospital operating layer',
    title: 'Admissions, clinical work, beds, and departments in one command layer.',
    detail:
      'Medic.pub coordinates patient identity, ADT movement, consultations, documents, labs, imaging references, stock, pharmacy, and role-based staff work.',
    metric: '54 modules',
    tone: '',
    icon: Building2
  },
  {
    name: 'Patients',
    eyebrow: 'Patient-facing care',
    title: 'Portal access for bills, records, messages, devices, and audit history.',
    detail:
      'Patients and families can see only what they are allowed to access while the hospital keeps every permission, share, and review traceable.',
    metric: 'Portal ready',
    tone: 'kaigo-front-product-card--cream',
    icon: HeartPulse
  },
  {
    name: 'Finance',
    eyebrow: 'Revenue cycle',
    title: 'Billing, insurance, TPA claims, Odoo references, and sync retries.',
    detail:
      'Finance teams can follow invoice state, claim packages, rejection reasons, resubmissions, payment references, and ERP reconciliation evidence.',
    metric: 'Odoo-first',
    tone: 'kaigo-front-product-card--gray',
    icon: WalletCards
  }
] as const;

export const ProductLinesTabs = () => {
  const [active, setActive] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hovering, setHovering] = useState(false);
  const line = productLines[active] ?? productLines[0];

  useEffect(() => {
    if (!autoRotate || hovering) return;
    const id = setInterval(() => {
      setActive((index) => (index + 1) % productLines.length);
    }, 2500);
    return () => clearInterval(id);
  }, [autoRotate, hovering]);

  const selectLine = (index: number) => {
    setAutoRotate(false);
    setActive(index);
  };

  return (
    <>
      <div className='kaigo-front-product-tabs' role='tablist' aria-label='Medic.pub product lines'>
        {productLines.map((item, index) => (
          <button
            key={item.name}
            type='button'
            role='tab'
            id={`product-line-tab-${index}`}
            aria-selected={index === active}
            aria-controls='product-line-panel'
            onClick={() => selectLine(index)}
          >
            {item.name}
          </button>
        ))}
      </div>

      <article
        key={line.name}
        id='product-line-panel'
        role='tabpanel'
        aria-labelledby={`product-line-tab-${active}`}
        className={`kaigo-front-product-card kaigo-front-product-card--panel ${line.tone}`}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <div>
          <line.icon aria-hidden='true' />
          <span>{line.eyebrow}</span>
        </div>
        <h3>{line.title}</h3>
        <p>{line.detail}</p>
        <strong>{line.metric}</strong>
      </article>
    </>
  );
};

export default ProductLinesTabs;
