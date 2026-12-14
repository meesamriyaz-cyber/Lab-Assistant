import { Menu, Sparkles } from 'lucide-react';
import { formatDate } from '../../config/ui.js';

export default function TopBar({ onMenuClick }) {
  return (
    <header className="topbar">
      <button className="mobile-menu" type="button" onClick={onMenuClick} aria-label="Open navigation">
        <Menu size={20} />
      </button>
      <div className="breadcrumb"><span>Workspace</span><i>/</i><b>Core ERP</b></div>
      <div className="topbar-tools">
        <div className="topbar-date"><span className="online-dot" />{formatDate(new Date(), { weekday: 'short', day: 'numeric', month: 'short' })}</div>
        <span className="topbar-divider" />
        <span className="topbar-spark"><Sparkles size={15} /> KDL / CORE</span>
      </div>
    </header>
  );
}
