
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { UserRole } from '../types';
import { Home, Users, MessageSquare, User as UserIcon, LogOut, Search, Shield, Crown, Calendar, Database, Compass } from 'lucide-react';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, isLoading, movies } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const isActive = (path: string) => location.pathname === path ? "text-violet-400" : "text-gray-400 hover:text-white";

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/deep-dive?search=${encodeURIComponent(searchTerm)}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center">
                  <img
                    src="https://cdn-icons-png.flaticon.com/512/3163/3163478.png"
                    alt="DiDitSlap Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                  DiDitSlap
                </span>
              </Link>

              <div className="hidden md:flex items-baseline space-x-4">
                <Link to="/" className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
                  <Home size={20} /> <span className="hidden md:inline">Discover</span>
                </Link>
                <Link to="/deep-dive" className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/deep-dive' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
                  <Compass size={20} /> <span className="hidden md:inline">Deep Dive</span>
                </Link>
                <Link to="/community" className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/community' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
                  <MessageSquare size={20} /> <span className="hidden md:inline">Community</span>
                </Link>
                {user && (
                  <Link to="/social" className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/social' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
                    <Users size={20} /> <span className="hidden md:inline">Social</span>
                  </Link>
                )}
                {user && user.role === UserRole.PREMIUM && (
                  <Link to="/schedule" className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/schedule' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
                    <Calendar size={20} /> <span className="hidden md:inline">Schedule</span>
                  </Link>
                )}
                {user && user.role !== UserRole.PREMIUM && user.role !== UserRole.ADMIN && (
                  <Link to="/subscription" className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive('/subscription')}`}>
                    <Crown size={16} className="text-amber-500" /> Premium
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden md:block relative z-50">
                <form onSubmit={handleSearch} className="flex items-center bg-slate-800 rounded-full px-3 py-1.5 border border-slate-700 focus-within:border-violet-500 focus-within:ring-1 focus-within:ring-violet-500 transition-all">
                  <Search size={14} className="text-slate-400 mr-2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search movies..."
                    className="bg-transparent border-none focus:outline-none text-sm w-48 text-slate-200 placeholder-slate-500"
                    autoComplete="off"
                  />
                </form>

                {/* Live Suggestions Dropdown */}
                {searchTerm.length > 1 && (
                  <div className="absolute top-full mt-2 left-0 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-fade-in">
                    {useStore().movies
                      .filter(m => m.title.toLowerCase().includes(searchTerm.toLowerCase()))
                      .slice(0, 5) // Limit to top 5
                      .map(movie => (
                        <Link
                          key={movie.id}
                          to={`/movie/${movie.id}`}
                          onClick={() => setSearchTerm('')}
                          className="flex items-center gap-3 p-3 hover:bg-slate-800 transition-colors border-b border-slate-800/50 last:border-0"
                        >
                          <img src={movie.posterUrl} alt="" className="w-8 h-12 object-cover rounded" />
                          <div>
                            <div className="text-sm font-bold text-slate-200">{movie.title}</div>
                            <div className="text-xs text-slate-500">{new Date(movie.releaseDate).getFullYear()} • {movie.director}</div>
                          </div>
                        </Link>
                      ))
                    }
                    {useStore().movies.filter(m => m.title.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 && (
                      <div className="p-4 text-center text-slate-500 text-sm italic">
                        No matches found. Press Enter to deep dive.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {user ? (
                <div className="flex items-center gap-4">
                  {user.role === UserRole.ADMIN && (
                    <Link to="/admin" className="text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-1">
                      <Shield size={14} /> Admin
                    </Link>
                  )}
                  {user.role === UserRole.PREMIUM && (
                    <span className="hidden sm:flex text-amber-400 text-xs font-bold border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 rounded-full items-center gap-1">
                      <Crown size={12} /> PRO
                    </span>
                  )}

                  <div className="relative group">
                    <Link to="/profile" className="flex items-center gap-2">
                      <img
                        src={user.avatarUrl || `https://ui-avatars.com/api/?name=${user.username || 'User'}&background=8b5cf6&color=fff`}
                        alt={user.username}
                        className={`w-8 h-8 rounded-full object-cover border-2 ${user.role === UserRole.PREMIUM ? 'border-amber-400' : 'border-slate-600'} hover:border-violet-500 transition-colors bg-slate-800`}
                      />
                    </Link>
                  </div>
                  <button onClick={logout} className="text-slate-400 hover:text-white">
                    <LogOut size={20} />
                  </button>
                </div>
              ) : (
                <Link to="/auth" className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 mb-16 md:mb-0">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <div className="w-12 h-12 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin"></div>
            <p className="text-slate-500 text-sm font-medium animate-pulse">DID IT SLAP</p>
          </div>
        ) : children}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm flex flex-col items-center gap-4">
          <div className="flex items-center gap-6">
            <p>© 2026 DiDitSlap. Deep Movie Discovery.</p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-lg border-t border-slate-800 z-50 pb-safe">
        <div className="flex justify-around items-center p-3">
          <Link to="/" className={`flex flex-col items-center gap-1 ${isActive('/')}`}>
            <Home size={22} />
            <span className="text-[10px] font-medium">Home</span>
          </Link>
          <Link to="/deep-dive" className={`flex flex-col items-center gap-1 ${isActive('/deep-dive')}`}>
            <Compass size={22} />
            <span className="text-[10px] font-medium">Explore</span>
          </Link>
          <Link to="/community" className={`flex flex-col items-center gap-1 ${isActive('/community')}`}>
            <MessageSquare size={22} />
            <span className="text-[10px] font-medium">Community</span>
          </Link>
          {user && (
            <Link to="/social" className={`flex flex-col items-center gap-1 ${isActive('/social')}`}>
              <Users size={22} />
              <span className="text-[10px] font-medium">Social</span>
            </Link>
          )}
          {user ? (
            <Link to="/profile" className={`flex flex-col items-center gap-1 ${isActive('/profile')}`}>
              <UserIcon size={22} />
              <span className="text-[10px] font-medium">Profile</span>
            </Link>
          ) : (
            <Link to="/auth" className={`flex flex-col items-center gap-1 ${isActive('/auth')}`}>
              <UserIcon size={22} />
              <span className="text-[10px] font-medium">Login</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Layout;
