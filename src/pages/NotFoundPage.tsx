import { Link } from 'react-router';

export const NotFoundPage = () => (
  <div className="prose">
    <h1>404: this dimension doesn’t exist</h1>
    <p>Check the address or go back to the catalog.</p>
    <Link className="button" to="/">
      Back to characters
    </Link>
  </div>
);
