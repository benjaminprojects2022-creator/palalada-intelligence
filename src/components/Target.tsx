import { TARGET, targetState, TARGET_LABEL } from '../lib/data';
import { rpM } from '../lib/format';

export function TargetBadge({ paid }: { paid: number }) {
  const s = targetState(paid);
  return <span className={`tgt tgt--${s}`}>{TARGET_LABEL[s]}</span>;
}
/** "Rp 35,6M short of the Rp 250jt minimum" style line. */
export function targetGap(paid: number) {
  if (paid >= TARGET.goal) return `${rpM(paid - TARGET.goal)} above the Rp 300jt target`;
  if (paid >= TARGET.min) return `${rpM(TARGET.goal - paid)} short of the Rp 300jt target`;
  return `${rpM(TARGET.min - paid)} short of the Rp 250jt minimum`;
}
export const TARGET_LINES = [
  { value: TARGET.high, tone: 'high' as const },
  { value: TARGET.goal, tone: 'goal' as const },
  { value: TARGET.min, tone: 'min' as const },
];
