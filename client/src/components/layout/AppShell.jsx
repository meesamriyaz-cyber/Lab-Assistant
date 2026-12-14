import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import TopBar from './TopBar.jsx';

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onNavigate={closeMenu} />
      {menuOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={closeMenu} />}
      <div className="app-main">
        <TopBar onMenuClick={() => setMenuOpen(value => !value)} />
        <main className="page-container"><Outlet /></main>
      </div>
    </div>
  );
}
