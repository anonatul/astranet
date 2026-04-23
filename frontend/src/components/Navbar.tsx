import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LogOut, LayoutDashboard, Crosshair, Menu, X } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/scan', label: 'New Scan', icon: Crosshair },
  ];

  return (
    <nav className="bg-cream/90 backdrop-blur-xl border-b border-cream-200 shadow-nav sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 group">
            <div className="w-8 sm:w-9 h-8 sm:h-9 bg-ink rounded-lg flex items-center justify-center shadow-pill group-hover:scale-105 transition-all duration-200">
              <Shield className="w-4 sm:w-5 h-4 sm:h-5 text-white" strokeWidth={2.5} />
            </div>
            <div className="hidden xs:block">
              <span className="text-base sm:text-lg font-display font-bold text-ink tracking-tight">AstraNet</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          {user && (
            <div className="hidden sm:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                      active 
                        ? 'bg-accent/10 text-accent' 
                        : 'text-ink-muted hover:text-ink hover:bg-cream-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden md:inline">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {/* User Actions */}
          {user && (
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Mobile menu button */}
              <button 
                className="sm:hidden p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-cream-50"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Desktop Status indicator */}
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs font-medium text-green-700">Online</span>
              </div>

              {/* User avatar - always visible */}
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-7 sm:w-8 h-7 sm:h-8 bg-ink rounded-lg flex items-center justify-center text-xs sm:text-sm font-display font-bold text-white">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-ink">{user.username}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="p-1.5 sm:p-2 rounded-lg text-ink-muted hover:text-severity-critical hover:bg-red-50 transition-all"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Mobile Navigation Menu */}
        {user && mobileMenuOpen && (
          <div className="sm:hidden border-t border-cream-200 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active 
                      ? 'bg-accent/10 text-accent' 
                      : 'text-ink-muted hover:text-ink hover:bg-cream-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
