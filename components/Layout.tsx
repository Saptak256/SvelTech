// FILE: components/Layout.tsx
import React, { useState } from 'react';
import { useLocation, Link, Outlet, useNavigate } from 'react-router-dom';
import { Home, Shirt, Sparkles, User, Users, Bell, Search, LogOut } from 'lucide-react';
import { useStore } from '../services/store';
import { FashionStylist } from './FashionStylist';

// --- NEW: Export this type so pages can use it ---
export type LayoutContextType = {
  setContextImage: (image: string | null) => void;
};

// Helper for Navigation Items
const NavItem = ({ to, icon: Icon, label, isActive, isMainAction }: any) => {
  if (isMainAction) {
    return (
      <Link to={to} className="group flex flex-col md:flex-row items-center md:px-4 md:py-3 md:bg-indigo-600 md:hover:bg-indigo-700 md:rounded-xl md:text-white md:shadow-md md:w-full transition-all md:mb-4">
        <div className="md:hidden bg-indigo-600 rounded-full p-3 shadow-lg text-white -mt-8 mb-1">
          <Icon size={28} />
        </div>
        <div className="hidden md:block mr-3">
          <Icon size={20} />
        </div>
        <span className="text-xs md:text-sm font-medium text-indigo-600 md:text-white">
          {label}
        </span>
      </Link>
    );
  }

  return (
    <Link 
      to={to} 
      className={`
        flex flex-col md:flex-row items-center md:px-4 md:py-3 md:rounded-xl md:w-full transition-colors md:mb-1
        ${isActive 
          ? 'text-indigo-600 md:bg-indigo-50 md:font-semibold' 
          : 'text-gray-400 hover:text-gray-600 md:hover:bg-gray-100'}
      `}
    >
      <Icon size={24} className="md:w-5 md:h-5 md:mr-3" />
      <span className="text-xs mt-1 md:mt-0 md:text-sm">{label}</span>
    </Link>
  );
};

export const Layout: React.FC = () => {
  const location = useLocation();
  const { logout } = useStore();
  const navigate = useNavigate();

  // --- NEW: State for AI Vision ---
  const [contextImage, setContextImage] = useState<string | null>(null);

  const handleLogout = () => {
    logout();
    navigate('/auth', { replace: true });
  };
  const hideNav = ['/onboarding', '/auth'].includes(location.pathname);

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden relative">
      
      {/* SIDEBAR */}
      {!hideNav && (
        <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 h-full flex-shrink-0">
          <div className="p-6 flex items-center">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg mr-3 flex items-center justify-center text-white font-bold">A</div>
            <h1 className="text-xl font-bold text-gray-800">AppName</h1>
          </div>

          <div className="flex-1 px-4 py-4">
            <NavItem to="/" icon={Home} label="Home" isActive={location.pathname === '/'} />
            <NavItem to="/wardrobe" icon={Shirt} label="Closet" isActive={location.pathname === '/wardrobe'} />
            <NavItem to="/generator" icon={Sparkles} label="Create" isActive={location.pathname === '/generator'} isMainAction />
            <NavItem to="/community" icon={Users} label="Community" isActive={location.pathname === '/community'} />
            <NavItem to="/profile" icon={User} label="Profile" isActive={location.pathname === '/profile'} />
          </div>

          <div className="p-4 border-t border-gray-100 mt-auto">
             <button onClick={handleLogout} className="flex items-center text-gray-400 hover:text-gray-600 text-sm px-4">
                <LogOut size={18} className="mr-3" /> Sign Out
             </button>
          </div>
        </aside>
      )}

      {/* RIGHT COLUMN */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Lumina</h2>
            <p className="text-xs text-gray-400">London, UK</p>
          </div>
          <div className="flex items-center gap-4 text-gray-400">
            <Search size={20} className="hover:text-gray-600 cursor-pointer" />
            <Bell size={20} className="hover:text-gray-600 cursor-pointer" />
            <div className="w-8 h-8 rounded-full bg-indigo-100 border border-indigo-200" />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 no-scrollbar pb-24 md:pb-8">
          {/* --- NEW: Pass the setter to pages --- */}
          <Outlet context={{ setContextImage } satisfies LayoutContextType} />
        </main>
      </div>

      {/* MOBILE NAV */}
      {!hideNav && (
        <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-gray-200 z-50 pb-safe">
          <div className="flex justify-around items-center h-16">
            <NavItem to="/" icon={Home} label="Home" isActive={location.pathname === '/'} />
            <NavItem to="/wardrobe" icon={Shirt} label="Closet" isActive={location.pathname === '/wardrobe'} />
            <NavItem to="/generator" icon={Sparkles} label="Create" isActive={location.pathname === '/generator'} isMainAction />
            <NavItem to="/community" icon={Users} label="Community" isActive={location.pathname === '/community'} />
            <NavItem to="/profile" icon={User} label="Profile" isActive={location.pathname === '/profile'} />
          </div>
        </nav>
      )}
      
      {/* --- NEW: Pass the image to the Stylist --- */}
      <FashionStylist currentContextImage={contextImage} />
    </div>
  );
};