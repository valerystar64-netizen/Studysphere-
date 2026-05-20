import { Home, MessageSquare, Sparkles, User, LogOut, PlaySquare } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { auth, signOut } from '../firebase';
import { useAuth } from '../AuthContext';

export default function BottomNav() {
  const { user } = useAuth();
  if(!user) return null;

  return (
    <>
      <div className="pb-20 md:pb-0" /> {/* Spacer */}
      <nav className="fixed bottom-0 w-full bg-white border-t border-slate-100 shadow-xl px-4 py-2 flex justify-between items-center z-50 md:top-0 md:bottom-auto md:w-64 md:h-screen md:flex-col md:justify-start md:border-r md:border-t-0 md:px-6 md:py-8 gap-6 transition-all">
        
        <div className="hidden md:flex items-center gap-3 w-full mb-8 text-slate-800">
          <div className="bg-gradient-to-tr from-[#FF2D55] to-[#FF476B] rounded-lg p-1.5 hidden md:block text-white shadow-md shadow-rose-500/30">
            <Sparkles size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800 hidden md:block">StudySphere</span>
        </div>

        <NavItem to="/" icon={<Home size={24} />} label="Home" />
        <NavItem to="/videos" icon={<PlaySquare size={24} />} label="Learn" />
        <NavItem to="/chat" icon={<MessageSquare size={24} />} label="Chat" />
        <NavItem to="/ai" icon={<Sparkles size={24} />} label="AI Assistant" />
        <NavItem to="/profile" icon={<User size={24} />} label="Profile" />
        
        <div className="md:mt-auto hidden md:block w-full">
            <button onClick={() => signOut(auth)} className="w-full flex items-center gap-4 p-3 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors">
              <LogOut size={24} />
              <span className="font-bold">Logout</span>
            </button>
        </div>
      </nav>
    </>
  );
}

function NavItem({ to, icon, label }: { to: string, icon: React.ReactNode, label: string }) {
  return (
    <NavLink 
      to={to} 
      className={({ isActive }) => 
        `flex flex-col md:flex-row items-center md:justify-start gap-1 md:gap-4 p-2 md:p-3 rounded-2xl md:rounded-xl md:w-full transition-all ${
          isActive 
            ? 'text-[#FF2D55] bg-[#FF2D55]/10 font-bold' 
            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50 font-medium'
        }`
      }
    >
      {icon}
      <span className="text-[10px] md:text-sm">{label}</span>
    </NavLink>
  );
}
