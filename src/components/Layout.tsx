import { Outlet } from 'react-router';

export const Layout = () => (
  <>
    <header className="header">Header</header>
    <main className="container">
      <Outlet />
    </main>
  </>
);
