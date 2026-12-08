import { Link } from "react-router";
import Button from "./Button.jsx";

function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-page px-5 text-center">
      <div className="grid justify-items-center gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">404 error</p>
        <h1 className="text-3xl font-bold text-main">Page not found</h1>
        <p className="max-w-md text-[var(--text-secondary)]">
          The page you are looking for may have moved or is no longer available.
        </p>
        <Link to="/">
          <Button>Back to dashboard</Button>
        </Link>
      </div>
    </main>
  );
}

export default NotFoundPage;
