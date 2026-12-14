import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import { Header } from './components/layout/Header';
import { CompareTray } from './components/submission/CompareTray';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { AssignmentDetailPage } from './pages/AssignmentDetailPage';
import { SubmissionDetailPage } from './pages/SubmissionDetailPage';
import { ComparePage } from './pages/ComparePage';
import { MySubmissionsPage } from './pages/MySubmissionsPage';
import { AdminPage } from './pages/AdminPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authChecked } = useAppStore();
  if (!authChecked) {
    return <div className="flex h-64 items-center justify-center text-sm text-slate-400">세션 확인 중...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function InstructorRoute({ children }: { children: React.ReactNode }) {
  const { user, authChecked } = useAppStore();
  if (!authChecked) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'INSTRUCTOR' && user.role !== 'ADMIN') {
    return <Navigate to="/assignments" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const fetchSession = useAppStore((s) => s.fetchSession);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Header />
        <main className="pb-20">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/assignments" element={<ProtectedRoute><AssignmentsPage /></ProtectedRoute>} />
            <Route path="/assignments/:id" element={<ProtectedRoute><AssignmentDetailPage /></ProtectedRoute>} />
            <Route path="/submissions/:id" element={<ProtectedRoute><SubmissionDetailPage /></ProtectedRoute>} />
            <Route path="/compare" element={<ProtectedRoute><ComparePage /></ProtectedRoute>} />
            <Route path="/my-submissions" element={<ProtectedRoute><MySubmissionsPage /></ProtectedRoute>} />
            <Route path="/admin" element={<InstructorRoute><AdminPage /></InstructorRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <CompareTray />
      </div>
    </BrowserRouter>
  );
}