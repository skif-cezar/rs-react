import { Outlet } from 'react-router';

export const CatalogPage = () => {
  return (
    <>
      <h1>Title</h1>
      <div className="catalog">
        <Outlet />
      </div>
    </>
  );
};
