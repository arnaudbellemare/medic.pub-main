'use client';

import { Building2, HeartPulse, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';

type ProductLine = { name: string; eyebrow: string; title: string; detail: string; metric: string };
const presentation = [
  { tone: '', icon: Building2 },
  { tone: 'kaigo-front-product-card--cream', icon: HeartPulse },
  { tone: 'kaigo-front-product-card--gray', icon: WalletCards }
] as const;

export const ProductLinesTabs = ({ productLines, ariaLabel }: { productLines: ProductLine[]; ariaLabel: string }) => {
  const [active, setActive] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hovering, setHovering] = useState(false);
  const line = productLines[active] ?? productLines[0]!;
  const activePresentation = presentation[active] ?? presentation[0];

  useEffect(() => {
    if (!autoRotate || hovering) return;
    const id = setInterval(() => {
      setActive((index) => (index + 1) % productLines.length);
    }, 2500);
    return () => clearInterval(id);
  }, [autoRotate, hovering, productLines.length]);

  const selectLine = (index: number) => {
    setAutoRotate(false);
    setActive(index);
  };

  return (
    <>
      <div className='kaigo-front-product-tabs' role='tablist' aria-label={ariaLabel}>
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
        className={`kaigo-front-product-card kaigo-front-product-card--panel ${activePresentation.tone}`}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <div>
          <activePresentation.icon aria-hidden='true' />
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
