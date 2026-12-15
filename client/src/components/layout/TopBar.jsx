import { Menu, Sparkles } from 'lucide-react';
import { formatDate, uiConfig } from '../../config/ui.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function TopBar({ onMenuClick }) {
  const { user } = useAuth();
  return (
    <header className="topbar">
      <button className="mobile-menu" type="button" onClick={onMenuClick} aria-label="Open navigation">
        <Menu size={20} />
      </button>
      <div className="breadcrumb"><span>Workspace</span><i>/</i><b>Core ERP</b></div>
      <div className="topbar-tools">
        <div className="topbar-date"><span className="online-dot" />{formatDate(new Date(), { weekday: 'short', day: 'numeric', month: 'short' })}</div>
        <span className="topbar-divider" />
        <span className="topbar-spark"><Sparkles size={15} /> {user?.isDemo && 'DEMO · '}{uiConfig.brand.shortName} / {user?.branchId?.toUpperCase() || 'MAIN'}</span>
      </div>
    </header>
  );
}
