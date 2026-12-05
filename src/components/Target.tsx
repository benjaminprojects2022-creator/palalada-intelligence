import { TARGET, targetState, TARGET_LABEL } from '../lib/data';
import { rpM } from '../lib/format';

export function TargetBadge({ gross }: { gross: number }) {
  const s = targetState(gross);
  return <span className={`tgt tgt--${s}`}>{TARGET_LABEL[s]}</span>;
}
/** "Rp 35,6M short of the Rp 250jt minimum" style line. */
export function targetGap(gross: number) {
  if (gross >= TARGET.goal) return `${rpM(gross - TARGET.goal)} above the Rp 300jt target`;
  if (gross >= TARGET.min) return `${rpM(TARGET.goal - gross)} short of the Rp 300jt target`;
  return `${rpM(TARGET.min - gross)} short of the Rp 250jt minimum`;
}
export const TARGET_LINES = [
  { value: TARGET.goal, label: 'Target Rp 300jt', tone: 'goal' as const },
  { value: TARGET.min, label: 'Minimum Rp 250jt', tone: 'min' as const },
];
