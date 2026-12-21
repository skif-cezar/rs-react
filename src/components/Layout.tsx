import { Link, NavLink, Outlet } from 'react-router';

export const Layout = () => (
  <>
    <header className="header">
      <Link to="/" className="logo">
        Portal index
      </Link>
      <nav className="nav">
        <NavLink to="/">Characters</NavLink>
        <NavLink to="/about">About</NavLink>
      </nav>
    </header>
    <main className="container">
      <Outlet />
    </main>
  </>
);
