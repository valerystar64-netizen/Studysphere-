import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import BottomNav from './components/BottomNav';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import AIAssistant from './pages/AIAssistant';
import ChatRooms from './pages/ChatRooms';
import Profile from './pages/Profile';
import VideoFeed from './pages/VideoFeed';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="h-screen bg-[#F8F9FC] flex items-center justify-center text-[#FF2D55] font-bold tracking-widest uppercase text-sm">Loading Student Data...</div>;
  
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="h-screen bg-[#F8F9FC] flex items-center justify-center text-[#FF2D55] font-bold tracking-widest uppercase text-sm">Loading...</div>;
  
  return !user ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="bg-[#F8F9FC] min-h-screen text-slate-800 selection:bg-[#FF2D55]/30 font-sans relative overflow-x-hidden">
          {/* Main App Background Elements (can be removed if you want a purer reference style) */}
          <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-rose-200/20 rounded-full blur-[100px] pointer-events-none z-0"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-orange-200/20 rounded-full blur-[100px] pointer-events-none z-0"></div>

          <div className="relative z-10 w-full h-full flex flex-col md:flex-row">
            <BottomNav />
            <div className="flex-1 w-full h-full md:pl-64">
              <Routes>
                <Route path="/login" element={<PublicRoute><AuthPage /></PublicRoute>} />
                <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                <Route path="/videos" element={<PrivateRoute><VideoFeed /></PrivateRoute>} />
                <Route path="/ai" element={<PrivateRoute><AIAssistant /></PrivateRoute>} />
                <Route path="/chat" element={<PrivateRoute><ChatRooms /></PrivateRoute>} />
                <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
              </Routes>
            </div>
          </div>
        </div>
      </Router>
    </AuthProvider>
  );
}
