import { Link, useLocation } from 'react-router-dom';
import { Zap, Scan, BookOpen, Info, TrendingUp, LogOut, User as UserIcon, Shield, HelpCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';

export default function Navbar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { toggleTheme } = useTheme();

  const navItems = [
    { path: '/', label: t('navScanner'), icon: Scan, protected: true },
    { path: '/trends', label: t('navTrends'), icon: TrendingUp, protected: true },
    { path: '/tips', label: t('navTips'), icon: BookOpen, protected: true },
    { path: '/guide', label: t('navGuide'), icon: HelpCircle, protected: true },
    { path: '/about', label: t('navAbout'), icon: Info, protected: false },
  ];

  const filteredNavItems = navItems.filter(item => {
    if (item.protected && !user) return false;
    if (user && user.status !== 'approved' && item.protected) return false;
    if (user && !user.isSubscribed && user.role !== 'admin' && item.protected && item.path !== '/profile') return false;
    return true;
  });

  return (
    <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border border-zinc-200 dark:border-white/10 rounded-2xl px-2 py-2 flex items-center gap-1 shadow-2xl transition-colors duration-300">
      <Link to="/" className="flex items-center gap-2 px-4 mr-2 border-r border-zinc-200 dark:border-white/10 hover:opacity-80 transition-opacity">
        <Zap className="w-5 h-5 text-emerald-500 fill-current" />
        <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white">RipeScan</span>
      </Link>
      
      <div className="flex items-center gap-1">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                isActive 
                  ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </Link>
          );
        })}

        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              location.pathname === '/admin'
                ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Admin
          </Link>
        )}
      </div>

      {user ? (
        <div className="flex items-center gap-1 ml-1 pl-1 border-l border-zinc-200 dark:border-white/10">
          <Link 
            to="/profile"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              location.pathname === '/profile'
                ? 'bg-emerald-500/10 text-emerald-500'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5 text-emerald-500" />
            <span className="max-w-[100px] truncate text-zinc-900 dark:text-white">{user.name}</span>
          </Link>
          <button
            onClick={logout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-rose-500 hover:bg-rose-500/5 transition-all"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1 ml-1 pl-1 border-l border-zinc-200 dark:border-white/10">
          <Link
            to="/login"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              location.pathname === '/login'
                ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5'
            }`}
          >
            {t('navLogin') || 'Sign In'}
          </Link>
        </div>
      )}
    </nav>
  );
}
