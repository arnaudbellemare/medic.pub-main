import { Logo } from '@repo/ui/components/logo';
import {
  BadgeDollarSign,
  ClipboardCheck,
  FileSearch,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  Warehouse
} from 'lucide-react';

const VIEW_W = 1000;
const VIEW_H = 800;
const HUB_X = 500;
const HUB_Y = 400;

const hubNodes = [
  { label: 'Admissions', Icon: ClipboardCheck, x: 14, y: 15 },
  { label: 'Clinical inbox', Icon: Stethoscope, x: 14, y: 38 },
  { label: 'Billing', Icon: ReceiptText, x: 14, y: 62 },
  { label: 'Patient portal', Icon: UsersRound, x: 14, y: 85 },
  { label: 'TPA + insurance', Icon: ShieldCheck, x: 86, y: 15 },
  { label: 'ERP sync', Icon: BadgeDollarSign, x: 86, y: 38 },
  { label: 'Operations', Icon: Warehouse, x: 86, y: 62 },
  { label: 'Governance', Icon: FileSearch, x: 86, y: 85 }
] as const;

function connectorPath(xPct: number, yPct: number) {
  const nx = (xPct / 100) * VIEW_W;
  const ny = (yPct / 100) * VIEW_H;
  const c1x = nx + (HUB_X - nx) * 0.5;
  const c2x = HUB_X - (HUB_X - nx) * 0.28;
  return `M ${nx.toFixed(1)} ${ny.toFixed(1)} C ${c1x.toFixed(1)} ${ny.toFixed(1)} ${c2x.toFixed(1)} ${HUB_Y} ${HUB_X} ${HUB_Y}`;
}

export function GapHub() {
  return (
    <div className='kaigo-front-gap-hub' aria-hidden='true'>
      <svg
        className='kaigo-hub-svg'
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio='none'
        role='presentation'
      >
        {hubNodes.map((node, index) => (
          <path key={node.label} id={`kaigo-hub-path-${index}`} className='kaigo-hub-line' d={connectorPath(node.x, node.y)} />
        ))}

        <g className='kaigo-hub-flow'>
          {hubNodes.flatMap((node, index) =>
            [0, 1].map((pass) => {
              const begin = `${-(index * 0.2 + pass * 1.45).toFixed(2)}s`;
              return (
                <circle key={`${node.label}-${pass}`} className='kaigo-hub-particle' r={6} opacity={0}>
                  <animateMotion dur='2.9s' begin={begin} repeatCount='indefinite' keyPoints='0;1' keyTimes='0;1' calcMode='linear'>
                    <mpath href={`#kaigo-hub-path-${index}`} />
                  </animateMotion>
                  <animate
                    attributeName='opacity'
                    values='0;1;1;0'
                    keyTimes='0;0.12;0.72;1'
                    dur='2.9s'
                    begin={begin}
                    repeatCount='indefinite'
                  />
                </circle>
              );
            })
          )}
        </g>
      </svg>

      <div className='kaigo-hub-center'>
        <Logo size={48} aria-hidden='true' />
      </div>

      {hubNodes.map((node) => (
        <div key={node.label} className='kaigo-hub-node' style={{ left: `${node.x}%`, top: `${node.y}%` }}>
          <span className='kaigo-hub-node-dot'>
            <node.Icon aria-hidden='true' />
          </span>
          <span className='kaigo-hub-node-label'>{node.label}</span>
        </div>
      ))}
    </div>
  );
}
