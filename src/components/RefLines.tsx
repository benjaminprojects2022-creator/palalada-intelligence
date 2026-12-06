import { REF_LINES } from '../lib/data';

export const REFERENCE_LINES = [
  { value: REF_LINES.high, tone: 'high' as const },
  { value: REF_LINES.mid, tone: 'goal' as const },
  { value: REF_LINES.low, tone: 'min' as const },
];
