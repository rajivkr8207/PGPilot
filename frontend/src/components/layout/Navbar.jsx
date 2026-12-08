import { Link, NavLink } from "react-router";
import { Building2, Menu } from "lucide-react";
import Button from "../common/Button.jsx";

function Navbar({
  brand = "PGPilot",
  brandTo = "/",
  links = [],
  actions,
  onMenuClick,
  className = "",
}) {
  return (
    <header className={`border-b border-border bg-surface ${className}`}>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {onMenuClick && (
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              aria-label="Open navigation"
              onClick={onMenuClick}
            >
              <Menu size={19} />
            </Button>
          )}
          <Link to={brandTo} className="flex items-center gap-2 font-bold text-main">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-white">
              <Building2 size={19} />
            </span>
            {brand}
          </Link>
        </div>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-blue-50 text-primary dark:bg-blue-950/40" : "text-[var(--text-secondary)] hover:bg-surface-soft hover:text-main"}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export default Navbar;
