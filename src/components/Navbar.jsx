import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import useLogout from '../hooks/useLogout';
import { Crosshair, LogOut, Menu, X } from 'lucide-react';

const links = [
  ['/', 'Home'], ['/about', 'About'], ['/matches', 'Matches'], ['/teams', 'Teams'],
  ['/players', 'Players'], ['/free-agents', 'Free Agents'], ['/tournaments', 'Tournaments'],
];

export default function Navbar() {
  const { user, loading } = useAuth();
  const { logout, signingOut } = useLogout();
  const accountLinks = loading ? [] : user
    ? [['/dashboard', 'Dashboard'], ['/my-rosters', 'My Rosters'], ['/profile', 'Profile']]
    : [['/login', 'Login'], ['/sign-up', 'Sign Up']];
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <header className="site-header">
      <div className="navbar container">
        <Link className="brand" to="/" onClick={close}>
          <Crosshair aria-hidden="true" /><span>CS2 <strong>ARENA</strong></span>
        </Link>
        <button className="menu-toggle" type="button" aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen}
          aria-controls="primary-navigation" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X /> : <Menu />}
        </button>
        <nav id="primary-navigation" aria-label="Main navigation" className={isOpen ? 'nav-links is-open' : 'nav-links'}>
          {[...links, ...accountLinks].map(([path, label]) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={close}>{label}</NavLink>
          ))}
          {user && <div className="nav-user">
            <span className="nav-user-email" title={user.email}>{user.email}</span>
            <button type="button" className="nav-logout" onClick={() => { close(); logout(); }} disabled={signingOut}>
              <LogOut size={15} aria-hidden="true" />{signingOut ? 'Signing out…' : 'Log out'}
            </button>
          </div>}
        </nav>
      </div>
    </header>
  );
}
