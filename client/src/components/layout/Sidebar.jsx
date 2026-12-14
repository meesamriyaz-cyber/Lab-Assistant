import { NavLink } from 'react-router-dom';
import { ChevronDown, LogOut } from 'lucide-react';
import { uiConfig } from '../../config/ui.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Brand from './Brand.jsx';

export default function Sidebar({ open = false, onNavigate }) {
  const { user, logout } = useAuth();
  const items = uiConfig.navigation.filter(item => !item.roles || item.roles.includes(user.role));
  const roleLabel = uiConfig.roles[user.role] || user.role;

  return (
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand /></div>
      <p className="sidebar-section-label">CENTRE</p>
      <nav className="primary-nav" aria-label="Main navigation">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}>
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
            {label === 'Lab orders' && <i className="nav-accent" />}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-centre-card">
          <span className="centre-seal">K</span>
          <span><b>{uiConfig.brand.shortName}</b><small>Single-centre workspace</small></span>
          <ChevronDown size={14} />
        </div>
        <div className="user-profile">
          <span className="user-avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
          <span className="user-profile-copy"><b>{user.name}</b><small>{roleLabel}</small></span>
          <button type="button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
  );
}
