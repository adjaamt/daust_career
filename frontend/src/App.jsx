import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';

// Student Page imports
import StudentProfile from './pages/Student/Profile';
import StudentApply from './pages/Student/Apply';
import StudentWeeklyLogs from './pages/Student/WeeklyLogs';

// Organization Page imports
import OrgCreateJob from './pages/OrgRep/CreateJob';
import OrgMatchHandshake from './pages/OrgRep/MatchHandshake';
import OrgManageInterns from './pages/OrgRep/ManageInterns';
import OrgProfile from './pages/OrgRep/Profile';

// Component imports
import Layout from './components/Layout';
import Login from './pages/Login';
import DevTray from './components/DevTray';

// Supervisor Page imports
import SupVerifyLog from './pages/Supervisors/VerifyLog';
import SupAcknowledgeLogs from './pages/Supervisors/AcknowledgeLogs';
import SupEvaluation from './pages/Supervisors/Evaluation';

// Career Service Page imports
import AdminSummary from './pages/CareerService/AdminSummary';
import AdminOpenings from './pages/CareerService/Openings';
import AdminReviewMatches from './pages/CareerService/ReviewMatches';
import AdminClosePlacement from './pages/CareerService/ClosePlacement';

function App() {
  const [user, setUser] = useState(null);
  const [initialized, setInitialized] = useState(false);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
  };

  useEffect(() => {
    // Session restoration
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
    }

    // Auto-logout on 401 Session Expiration
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          handleLogout();
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );

    setInitialized(true);

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Initializing secure directory session...
      </div>
    );
  }

  // Role Guard Wrapper
  const RoleRoute = ({ allowedRoles, children }) => {
    if (!user) {
      return <Navigate to="/login" replace />;
    }
    if (!allowedRoles.includes(user.role)) {
      // Direct unauthorized roles to their respective default pages
      const defaults = {
        STUDENT: '/student/profile',
        ORG_REP: '/org/jobs',
        PROF_SUPERVISOR: '/supervisor/verify',
        ACAD_SUPERVISOR: '/professor/acknowledge',
        CAREER_STAFF: '/admin/dashboard',
      };
      return <Navigate to={defaults[user.role] || '/login'} replace />;
    }
    return children;
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Login Route */}
        <Route 
          path="/login" 
          element={
            user ? (
              <Navigate 
                to={
                  user.role === 'STUDENT' ? '/student/profile' :
                  user.role === 'ORG_REP' ? '/org/jobs' :
                  user.role === 'PROF_SUPERVISOR' ? '/supervisor/verify' :
                  user.role === 'ACAD_SUPERVISOR' ? '/professor/acknowledge' :
                  '/admin/dashboard'
                } 
                replace 
              />
            ) : (
              <Login onLoginSuccess={handleLoginSuccess} />
            )
          } 
        />

        {/* Master Guarded Layout Viewport */}
        <Route element={<Layout user={user} onLogout={handleLogout} />}>
          {/* Default Root Redirect */}
          <Route 
            path="/" 
            element={
              <Navigate 
                to={
                  user?.role === 'STUDENT' ? '/student/profile' :
                  user?.role === 'ORG_REP' ? '/org/jobs' :
                  user?.role === 'PROF_SUPERVISOR' ? '/supervisor/verify' :
                  user?.role === 'ACAD_SUPERVISOR' ? '/professor/acknowledge' :
                  '/admin/dashboard'
                } 
                replace 
              />
            } 
          />

          {/* STUDENT ROUTES */}
          <Route 
            path="/student/profile" 
            element={
              <RoleRoute allowedRoles={['STUDENT']}>
                <StudentProfile />
              </RoleRoute>
            } 
          />
          <Route 
            path="/student/apply" 
            element={
              <RoleRoute allowedRoles={['STUDENT']}>
                <StudentApply />
              </RoleRoute>
            } 
          />
          <Route 
            path="/student/logs" 
            element={
              <RoleRoute allowedRoles={['STUDENT']}>
                <StudentWeeklyLogs />
              </RoleRoute>
            } 
          />

          {/* ORG_REP ROUTES */}
          <Route 
            path="/org/profile" 
            element={
              <RoleRoute allowedRoles={['ORG_REP']}>
                <OrgProfile />
              </RoleRoute>
            } 
          />
          <Route 
            path="/org/jobs" 
            element={
              <RoleRoute allowedRoles={['ORG_REP']}>
                <OrgCreateJob />
              </RoleRoute>
            } 
          />
          <Route 
            path="/org/handshakes" 
            element={
              <RoleRoute allowedRoles={['ORG_REP']}>
                <OrgMatchHandshake />
              </RoleRoute>
            } 
          />
          <Route 
            path="/org/interns" 
            element={
              <RoleRoute allowedRoles={['ORG_REP']}>
                <OrgManageInterns />
              </RoleRoute>
            } 
          />

          {/* SUPERVISOR ROUTES (Field Supervisor) */}
          <Route 
            path="/supervisor/verify" 
            element={
              <RoleRoute allowedRoles={['PROF_SUPERVISOR']}>
                <SupVerifyLog />
              </RoleRoute>
            } 
          />
          <Route 
            path="/supervisor/evaluate" 
            element={
              <RoleRoute allowedRoles={['PROF_SUPERVISOR']}>
                <SupEvaluation />
              </RoleRoute>
            } 
          />

          {/* PROFESSOR ROUTES (Academic Supervisor) */}
          <Route 
            path="/professor/acknowledge" 
            element={
              <RoleRoute allowedRoles={['ACAD_SUPERVISOR']}>
                <SupAcknowledgeLogs />
              </RoleRoute>
            } 
          />
          <Route 
            path="/professor/close" 
            element={
              <RoleRoute allowedRoles={['ACAD_SUPERVISOR']}>
                <AdminClosePlacement />
              </RoleRoute>
            } 
          />

          {/* CAREER_STAFF ROUTES */}
          <Route 
            path="/admin/dashboard" 
            element={
              <RoleRoute allowedRoles={['CAREER_STAFF']}>
                <AdminSummary />
              </RoleRoute>
            } 
          />
          <Route 
            path="/admin/openings" 
            element={
              <RoleRoute allowedRoles={['CAREER_STAFF']}>
                <AdminOpenings />
              </RoleRoute>
            } 
          />
          <Route 
            path="/admin/matches" 
            element={
              <RoleRoute allowedRoles={['CAREER_STAFF']}>
                <AdminReviewMatches />
              </RoleRoute>
            } 
          />
          <Route 
            path="/admin/close" 
            element={
              <RoleRoute allowedRoles={['CAREER_STAFF']}>
                <AdminClosePlacement />
              </RoleRoute>
            } 
          />
        </Route>

        {/* Catch-all Wildcard Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DevTray />
    </BrowserRouter>
  );
}

export default App;
