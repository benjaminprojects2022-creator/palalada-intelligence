import { useEffect, useState } from 'react';
import { MODULES, type ModuleDef } from './lib/registry';
import { MONTHS } from './lib/data';
import { MONTH_NAMES } from './lib/format';
import { Icon } from './components/Icon';
import { StatusBadge } from './components/ui';
import { Executive } from './pages/Executive';
import { Sales } from './pages/Sales';
import { Completeness } from './pages/Completeness';
import { Planned } from './pages/Planned';
import { Financial } from './pages/Financial';
import { Summary } from './pages/Summary';
import { MenuEng } from './pages/MenuEng';
import { FnbCost } from './pages/FnbCost';
import { Inventory } from './pages/Inventory';
import { Operations } from './pages/Operations';
import { Marketing } from './pages/Marketing';
import { Annual } from './pages/Annual';
import { Report } from './pages/Report';
import { Guest } from './pages/Guest';

const GROUPS: ModuleDef['group'][] = ['Overview', 'Performance', 'Operations', 'Reporting', 'Data & settings'];
const NO_PERIOD = new Set(['summary', 'annual', 'guest', 'completeness', 'import', 'settings']);

function useRoute() {
  const read = () => (window.location.hash.replace(/^#\/?/, '') || 'summary').split('?')[0];
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function App() {
  const route = useRoute();
  const [month, setMonth] = useState(MONTHS[MONTHS.length - 1]);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const mod = MODULES.find((m) => m.id === route) ?? MODULES[0];

  useEffect(() => { setDrawer(false); window.scrollTo(0, 0); document.title = `${mod.label} · Palalada Intelligence`; }, [route]);

  let page;
  if (mod.id === 'summary') page = <Summary />;
  else if (mod.id === 'executive') page = <Executive month={month} />;
  else if (mod.id === 'sales') page = <Sales month={month} />;
  else if (mod.id === 'financial') page = <Financial month={month} />;
  else if (mod.id === 'menu') page = <MenuEng month={month} />;
  else if (mod.id === 'fnb-cost') page = <FnbCost month={month} />;
  else if (mod.id === 'inventory') page = <Inventory month={month} />;
  else if (mod.id === 'operations') page = <Operations month={month} />;
  else if (mod.id === 'marketing') page = <Marketing month={month} />;
  else if (mod.id === 'guest') page = <Guest />;
  else if (mod.id === 'annual') page = <Annual />;
  else if (mod.id === 'monthly') page = <Report key="m" month={month} kind="monthly" />;
  else if (mod.id === 'shareholder') page = <Report key="s" month={month} kind="shareholder" />;
  else if (mod.id === 'completeness') page = <Completeness />;
  else page = <Planned mod={mod} />;

  return (
    <div className={`app ${collapsed ? 'app--collapsed' : ''} ${drawer ? 'app--drawer' : ''}`}>
      <div className="ground" aria-hidden="true"><i /><i /><i /></div>

      <aside className="sidebar glass-strong" aria-label="Main navigation">
        <div className="brand">
          <img src="/brand/palalada-logo.png" alt="" className="brand__logo" />
          <div className="brand__text">
            <span className="brand__name">Palalada</span>
            <span className="brand__tag">Tradition Redefined</span>
          </div>
          <button className="icon-btn sidebar__close" onClick={() => setDrawer(false)} aria-label="Close menu"><Icon name="x" /></button>
        </div>
        <nav className="nav">
          {GROUPS.map((g) => (
            <div className="nav__group" key={g}>
              <p className="nav__heading">{g}</p>
              {MODULES.filter((m) => m.group === g).map((m) => (
                <a key={m.id} href={`#/${m.id}`} className={`nav__item ${m.id === mod.id ? 'is-active' : ''} ${m.built ? '' : 'is-planned'}`} aria-current={m.id === mod.id ? 'page' : undefined} title={m.label}>
                  <Icon name={m.icon} />
                  <span className="nav__label">{m.label}</span>
                  {!m.built && <span className="nav__soon">P{m.phase}</span>}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <button className="nav__collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <Icon name="panel" /> <span className="nav__label">{collapsed ? 'Expand' : 'Collapse'}</span>
        </button>
      </aside>
      <div className="scrim" onClick={() => setDrawer(false)} aria-hidden="true" />

      <div className="main">
        <header className="topbar glass-strong">
          <button className="icon-btn topbar__menu" onClick={() => setDrawer(true)} aria-label="Open menu"><Icon name="panel" /></button>
          <div className="topbar__where">
            <span className="topbar__outlet">Palalada Bali · Sira Village</span>
            <span className="topbar__module">{mod.label}</span>
          </div>
          <div className="topbar__right">
            {!NO_PERIOD.has(mod.id) && (
              <label className="period">
                <span>Period</span>
                <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Reporting month">
                  {MONTHS.map((m) => <option key={m} value={m}>{MONTH_NAMES[m]}</option>)}
                </select>
              </label>
            )}
            <span className="proto" title="Prototype: data is bundled with the app; sign-in and roles arrive in Phase 4">
              <Icon name="lock" size={14} /> Prototype
            </span>
          </div>
        </header>

        <main className="content" id="content">{page}</main>

        <footer className="foot">
          <span>Palalada Intelligence · prototype v0.2 · data 1 Aug – 30 Nov 2026 from iSeller POS and outlet reports</span>
          <span className="foot__status"><StatusBadge status="available" /><StatusBadge status="partial" /><StatusBadge status="na" /></span>
        </footer>
      </div>
    </div>
  );
}
