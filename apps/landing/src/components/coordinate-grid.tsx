'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

export function CoordinateGrid({ children, showMore, showLess }: { children: React.ReactNode; showMore: string; showLess: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`kaigo-front-coordinate-wrap${expanded ? ' is-expanded' : ''}`}>
      <div className='kaigo-front-coordinate-grid'>{children}</div>
      <button
        type='button'
        className='kaigo-front-coordinate-more'
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span>{expanded ? showLess : showMore}</span>
        <ChevronDown aria-hidden='true' />
      </button>
    </div>
  );
}
