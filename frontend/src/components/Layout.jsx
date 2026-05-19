import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';

const Layout = ({ user, onLogout }) => {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen p-4 flex gap-6 overflow-hidden">
      {/* Beautiful sidebar navigation */}
      <Sidebar user={user} onLogout={onLogout} />

      {/* Main viewport */}
      <main className="flex-1 min-h-[calc(100vh-2rem)] overflow-y-auto pr-2">
        <div className="max-w-6xl mx-auto py-4">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
