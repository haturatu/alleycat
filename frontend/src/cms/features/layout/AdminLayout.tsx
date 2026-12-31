import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { pb } from "@cms/lib/pb";
import { AdminButton, AdminDialog } from "@cms/ui/AriaControls";
import "@cms/styles/index.css";
import "highlight.js/styles/github-dark.css";

export default function AdminLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const logout = () => {
    pb.authStore.clear();
    navigate("/");
  };

  const closeSidebar = () => setSidebarOpen(false);

  const navigation = (
    <nav aria-label="Admin" className="admin-nav">
      <NavLink to="/posts" onClick={closeSidebar}>
        Posts
      </NavLink>
      <NavLink to="/pages" onClick={closeSidebar}>
        Pages
      </NavLink>
      <NavLink to="/settings" onClick={closeSidebar}>
        Settings
      </NavLink>
      <AdminButton onPress={() => { closeSidebar(); logout(); }}>
        Sign Out
      </AdminButton>
    </nav>
  );

  return (
    <div className="admin-shell">
      <a className="mdst-button admin-skip-link" href="#admin-content">
        Skip to content
      </a>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <strong>Admin</strong>
          <p className="admin-note">Posts, pages, and site settings.</p>
        </div>
        {navigation}
      </aside>
      <AdminDialog open={sidebarOpen} onClose={closeSidebar} title="Admin" variant="drawer">
        {navigation}
      </AdminDialog>
      <main className="admin-main" id="admin-content" tabIndex={-1}>
        <div className="admin-main-chrome">
          <p className="admin-eyebrow">Content</p>
          <p className="admin-note">Draft, review, and ship content.</p>
        </div>
        <AdminButton className="admin-sidebar-toggle" onPress={() => setSidebarOpen(true)}>
          <span aria-hidden="true">☰</span> Menu
        </AdminButton>
        <Outlet />
      </main>
    </div>
  );
}
