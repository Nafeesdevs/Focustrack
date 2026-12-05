import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="not-found">
      <p className="num muted">404</p>
      <h2>That page isn&apos;t here.</h2>
      <p className="muted">
        The link may be old, or the page may have moved. Today is still a good
        place to start.
      </p>
      <Link to="/dashboard" className="btn btn-primary">
        Back to today
      </Link>
    </div>
  );
}
