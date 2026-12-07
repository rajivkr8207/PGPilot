import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Bell, ChevronDown, Menu, Moon, Search, Sun } from "lucide-react";
import { toggleTheme } from "../../features/theme/themeSlice.js";

function Topbar({ role, roles, roleLabel, onRoleChange, onMenuClick, onAction }) {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.theme.mode);
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const roleNames = { superadmin: "Super Admin", pgowner: "PG Owner", pgmanager: "PG Manager", tenant: "Tenant" };

  return (
    <header className="topbar">
      <button className="mobile-menu icon-button" aria-label="Open navigation" onClick={onMenuClick}><Menu size={21} /></button>
      <label className="search-box">
        <Search size={18} aria-hidden="true" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search anything..." aria-label="Search" />
        <kbd>⌘ K</kbd>
      </label>
      <div className="topbar-actions">
        <button className="icon-button theme-toggle" onClick={() => dispatch(toggleTheme())} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="popover-anchor">
          <button className={`icon-button notification-button ${showNotifications ? "is-open" : ""}`} aria-label="Notifications" aria-expanded={showNotifications} onClick={() => setShowNotifications(!showNotifications)}>
            <Bell size={18} /><span className="notification-dot" />
          </button>
          {showNotifications && <div className="popover notification-popover"><strong>Notifications</strong><p><span className="notice-dot" /> 3 rent payments need your attention.</p><p><span className="notice-dot notice-dot--blue" /> Your weekly report is ready.</p><button onClick={() => { setShowNotifications(false); onAction("All notifications marked as read"); }}>Mark all as read</button></div>}
        </div>
        <div className="topbar-divider" />
        <button className="profile-button" aria-label={`Current role: ${roleLabel}`} onClick={() => { setShowRoleMenu(!showRoleMenu); setShowNotifications(false); }} aria-expanded={showRoleMenu}>
          <span className="profile-avatar">{role === "tenant" ? "A" : role === "pgmanager" ? "A" : "R"}</span>
          <span className="profile-copy"><strong>{role === "tenant" ? "Aditi Sharma" : role === "pgmanager" ? "Ananya Rao" : "Rajiv Kumar"}</strong><small>{roleLabel}</small></span>
          <ChevronDown className="profile-chevron" size={15} />
        </button>
        {showRoleMenu && (
          <div className="role-menu">
            <div className="role-menu-label">SWITCH DASHBOARD</div>
            {roles.map((item) => <button className={role === item ? "role-option role-option--active" : "role-option"} key={item} onClick={() => { onRoleChange(item); setShowRoleMenu(false); }}><span>{roleNames[item]}</span>{role === item && <span className="role-check">✓</span>}</button>)}
          </div>
        )}
      </div>
    </header>
  );
}

export default Topbar;
