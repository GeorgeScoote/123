import { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, Gauge, History, Settings, Users, FlaskConical, LineChart, Shield } from 'lucide-react';
import { useI18n } from '../lib/i18n';

function NavItem({
  to,
  icon,
  label
}: {
  to: string;
  icon: ReactNode;
  label: string;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `navItem ${isActive ? 'navItemActive' : ''}`
      }
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}

export default function Shell({
  title,
  right,
  children
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="brand">
          <Activity size={18} />
          <div>
            <div className="brandTitle">{t('app.brand')}</div>
            <div className="brandSub">{t('app.subtitle')}</div>
          </div>
        </div>

        <nav className="nav">
          <NavItem to="/" icon={<Gauge size={16} />} label={t('nav.dashboard')} />
          <NavItem to="/analyze" icon={<Activity size={16} />} label={t('nav.analyze')} />
          <NavItem to="/history" icon={<History size={16} />} label={t('nav.history')} />
          <NavItem to="/insights" icon={<LineChart size={16} />} label={t('nav.insights')} />
          <NavItem to="/personas" icon={<Users size={16} />} label={t('nav.personas')} />
          <NavItem to="/model-lab" icon={<FlaskConical size={16} />} label={t('nav.modelLab')} />
          <NavItem to="/team" icon={<Shield size={16} />} label={t('nav.team')} />
          <NavItem to="/settings" icon={<Settings size={16} />} label={t('nav.settings')} />
        </nav>
      </aside>

      <main className="main">
        <div className="topbar">
          <div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{title}</div>
            <div className="muted">Privacy-preserving sentiment inference</div>
          </div>
          <div className="spacer" />
          <button
            onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
            className="pill"
            style={{ cursor: 'pointer' }}
          >
            {lang === 'en' ? '中文' : 'EN'}
          </button>
          {right}
        </div>

        {children}
      </main>
    </div>
  );
}
