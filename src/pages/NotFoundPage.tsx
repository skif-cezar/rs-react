import { Link } from 'react-router';
import notFoundGif from '../assets/not-found-404.gif';

export const NotFoundPage = () => (
  <div className="prose">
    <h1 className="prose__title">404: this dimension doesn’t exist</h1>
    <figure className="not-found-media">
      <img
        src={notFoundGif}
        alt="Confused John Travolta looking around in an empty hallway"
        width={480}
        height={270}
      />
    </figure>
    <Link className="button" to="/">
      Back to characters
    </Link>
  </div>
);
