import type { ModuleDef } from '../lib/registry';
import { Panel, StatusBadge } from '../components/ui';
import { Icon } from '../components/Icon';

const PHASE: Record<number, string> = {
  3: 'Phase 3 · Core dashboard', 4: 'Phase 4 · Data infrastructure', 5: 'Phase 5 · Operational modules', 6: 'Phase 6 · Reporting',
};

export function Planned({ mod }: { mod: ModuleDef }) {
  return (
    <div className="page">
      <div className="page__intro">
        <p className="eyebrow">{mod.label}</p>
        <h1 className="page__title">{mod.summary}</h1>
        <p className="page__lead">This module is scheduled for {PHASE[mod.phase] ?? `phase ${mod.phase}`}. Nothing here is a placeholder figure: the module opens once it is built on the data below.</p>
      </div>
      <div className="grid-2">
        <Panel title="Data it will use">
          <ul className="statuslist">
            {mod.feeds.map((f) => <li key={f}><Icon name="box" size={15} /> {f}</li>)}
          </ul>
        </Panel>
        <Panel title="Data status today">
          <p className="statusline"><StatusBadge status={mod.status} /></p>
          <p className="note">{mod.status === 'pending' ? 'Built around manual entry by managers: it starts empty and fills as records are added.' : mod.status === 'partial' ? 'Some inputs are missing; the module will show what it can and mark the rest.' : 'All inputs are on hand.'}</p>
        </Panel>
      </div>
    </div>
  );
}
