import { useState } from "react";

type NavItem = {
  icon: string;
  label: string;
  href: string;
  badge?: {
    class: string;
    content: string;
  };
};

function NavBar() {
  const [isOpen, setIsOpen] = useState(false);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  // Define nav items array with updated routes
  const navItems: NavItem[] = [
    { icon: 'bi-house', label: 'Dashboard', href: '/admin' },
    { icon: 'bi-arrow-right', label: 'Back to home', href: '/dashboard' },
    { icon: 'bi-bar-chart', label: 'Loans', href: '/admin/loan-requests' },
        { icon: 'bi-arrow-up', label: 'Ongoing loans', href: '/admin/ongoing-loans' },
    { icon: 'bi-wallet', label: 'Investments', href: '/admin/investments' },
    { icon: 'bi-people', label: 'Users', href: '/admin/users' },
    { icon: 'bi-bookmarks', label: 'Transactions', href: '/admin/transactions' }, // Example for deposits
    // { icon: 'bi-wallet2', label: 'Withdrawals', href: '/admin/incoming-withdraws' }   // Example for withdrawals
  ];

  return (
    <>
      {/* Small screen bar (hamburger icon) */}
      <button className="navbar-toggler d-lg-none" type="button" onClick={toggleSidebar}>
        <i className="bi bi-list"></i>
      </button>

      {/* Sidebar Overlay */}
      <div className={`sidebar-overlay ${isOpen ? 'show' : ''}`} onClick={toggleSidebar}></div>

      {/* Sidebar Navigation */}
      <nav className={`navbar-vertical ${isOpen ? 'show' : ''}`}>
        <div className="container-fluid">
          <a className="navbar-brand py-lg-2 mb-lg-5 px-lg-6 me-0" href="#">
            <img width="50" src="/logo.png" alt="..." />
          </a>

          <div className="navbar-collapse">
            <ul className="navbar-nav">
              {navItems.map((item, index) => (
                <li className="nav-item" key={index}>
                  <a className="nav-link" href={item.href}>
                    <i className={`bi ${item.icon}`}></i> {item.label}
                    {item.badge && (
                      <span className={`badge ${item.badge.class} rounded-pill d-inline-flex align-items-center ms-auto`}>{item.badge.content}</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>

            <hr className="navbar-divider my-5 opacity-20" />
          </div>
        </div>

      </nav>
    </>
  );
}

export default NavBar;
