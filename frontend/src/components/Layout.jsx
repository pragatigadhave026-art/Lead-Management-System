import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
    { to: '/leads', icon: 'bi-people', label: 'Leads' },
    { to: '/leads/new', icon: 'bi-person-plus', label: 'Add Lead' },
  ];

  const adminItems = [
    { to: '/users', icon: 'bi-shield-lock', label: 'Users' },
    { to: '/statuses', icon: 'bi-tags', label: 'Lead Statuses' },
  ];

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="lms-shell">
      {sidebarOpen && (
        <div className="lms-sidebar-backdrop d-lg-none" onClick={closeSidebar} />
      )}

      {/* Sidebar */}
      <aside className={`lms-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="lms-sidebar-brand d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <span className="lms-brand-icon">
              <i className="bi bi-funnel-fill" />
            </span>
            <div>
              <div className="fw-bold text-white lh-sm">LeadFlow</div>
              <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                Lead Management
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm text-light d-lg-none"
            onClick={closeSidebar}
            aria-label="Close navigation"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="p-3 d-flex flex-column gap-1 flex-grow-1">
          <div
            className="text-uppercase text-secondary fw-semibold px-2 mb-1"
            style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}
          >
            Workspace
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/leads'}
              className={({ isActive }) => `lms-nav-link ${isActive ? 'active' : ''}`}
              onClick={closeSidebar}
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <div
                className="text-uppercase text-secondary fw-semibold px-2 mt-4 mb-1"
                style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}
              >
                Administration
              </div>
              {adminItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `lms-nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeSidebar}
                >
                  <i className={`bi ${item.icon}`} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>

        <div className="p-3 border-top border-secondary border-opacity-25">
          <div className="d-flex align-items-center gap-2 mb-3">
            <div
              className="rounded-circle bg-primary text-white fw-semibold d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ width: 36, height: 36 }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-white small fw-semibold text-truncate">{user?.name}</div>
              <div className="text-secondary text-truncate" style={{ fontSize: '0.73rem' }}>
                {user?.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline-light btn-sm w-100"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right me-1" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lms-main">
        <header className="lms-topbar d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <i className="bi bi-list fs-5" />
            </button>
            <span className="fw-semibold text-dark d-none d-sm-inline">
              Lead Management System
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span
              className={`badge rounded-pill px-3 py-2 ${
                isAdmin ? 'bg-primary-subtle text-primary' : 'bg-success-subtle text-success'
              }`}
            >
              <i className={`bi ${isAdmin ? 'bi-shield-check' : 'bi-person'} me-1`} />
              {isAdmin ? 'Admin' : 'User'}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-none d-sm-inline-flex align-items-center"
              onClick={handleLogout}
            >
              <i className="bi bi-box-arrow-right me-1" />
              Logout
            </button>
          </div>
        </header>

        <main className="lms-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
