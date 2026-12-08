import { Outlet } from "react-router";

function AppLayout({ header, sidebar, children, className = "" }) {
  return (
    <div className={`min-h-screen bg-page text-main ${className}`}>
      {sidebar}
      <div className="min-w-0">
        {header}
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
