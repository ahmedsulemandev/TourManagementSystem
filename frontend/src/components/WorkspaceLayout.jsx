import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, CreditCard, LayoutDashboard, LogOut, Map, Menu, Mountain, Star, Users, X } from 'lucide-react';
import { useAuth } from '../context/useAuth';

const adminNavigation = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Tours', to: '/admin/tours', icon: Mountain },
  { label: 'Destinations', to: '/admin/destinations', icon: Map },
  { label: 'Bookings', to: '/admin/bookings', icon: CalendarDays },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Reviews', to: '/admin/reviews', icon: Star },
];

const staffNavigation = [
  { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
  { label: 'Bookings', to: '/staff/bookings', icon: CalendarDays },
  { label: 'Reviews', to: '/staff/reviews', icon: Star },
];

function WorkspaceShell({ area, navigation, children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const heading = area === 'admin' ? 'ADMINISTRATION' : 'STAFF WORKSPACE';

  return (
    <div className={`workspace workspace--${area}`}>
      <button className="workspace-menu-toggle" type="button" aria-label={sidebarOpen ? 'Close workspace navigation' : 'Open workspace navigation'} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)}>
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      {sidebarOpen && <button className="workspace-scrim" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`workspace-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <Link className="workspace-brand" to={area === 'admin' ? '/admin/dashboard' : '/staff/dashboard'} onClick={() => setSidebarOpen(false)}>
          <span className="workspace-brand__mark"><Mountain size={19} strokeWidth={1.6} /></span>
          <span>Mountain<span>Mate</span></span>
        </Link>
        <p className="workspace-sidebar__label">{heading}</p>
        <nav className="workspace-nav" aria-label={`${area} navigation`}>
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `workspace-nav__link${isActive ? ' is-active' : ''}`} onClick={() => setSidebarOpen(false)}>
              <Icon size={17} strokeWidth={1.7} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="workspace-sidebar__bottom">
          <Link className="workspace-public-link" to="/"><span>Public website</span><ArrowUpRight size={15} /></Link>
          <div className="workspace-account"><span className="workspace-account__initial">{user?.email?.[0]?.toUpperCase() || 'M'}</span><span className="workspace-account__email">{user?.email}</span></div>
          <button className="workspace-logout" type="button" onClick={logout}><LogOut size={15} /> Sign out</button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <span>{area === 'admin' ? 'MountainMate / Admin' : 'MountainMate / Staff'}</span>
          <span className="workspace-role">{area === 'admin' ? 'Administrator' : 'Staff member'}</span>
        </header>
        <div className="workspace-content">{children || <Outlet />}</div>
      </div>
    </div>
  );
}

export function AdminLayout() {
  return <WorkspaceShell area="admin" navigation={adminNavigation} />;
}

export function StaffLayout() {
  return <WorkspaceShell area="staff" navigation={staffNavigation} />;
}
