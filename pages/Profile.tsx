import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { UserRole, User } from '../types';
import { Navigate, Link, useParams } from 'react-router-dom';
import { Crown, Calendar, Film, Users, Trash2, Mail, User as UserIcon, Heart, UserPlus, UserCheck } from 'lucide-react';
import api from '../services/apiService';

const Profile: React.FC = () => {
  const { user, movies, upgradeToPremium, removeFromWatchlist, groupSessions, cancelGroupSession } = useStore();
  const { userId } = useParams<{ userId: string }>();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ followers: 0, following: 0, isFollowing: false });
  const [loading, setLoading] = useState(true);

  const isOwnProfile = !userId || (user && user.id === userId);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        if (isOwnProfile && user) {
          setProfileUser(user);
          // Fetch stats for own profile
          const s = await api.getSocialStats(user.id);
          setStats(s);
        } else if (userId) {
          // Fetch public profile
          // We need a getPublicUser method or reuse getUser from list?
          // For now, let's assume we can fetch by ID. 
          // Since we don't have a direct getPublicUser(id), we can search or add it.
          // Efficient way: api.getUsers() filter? No, inefficient.
          // Let's add getUser(id) to apiService or use existing route if available.
          const res = await api.getUser(userId);
          setProfileUser(res);

          if (user) {
            const s = await api.getSocialStats(userId, user.id);
            setStats(s);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId, user, isOwnProfile]);

  const toggleFollow = async () => {
    if (!user || !profileUser) return;
    try {
      const res = await api.toggleFollow(profileUser.id, user.id);
      setStats(prev => ({
        ...prev,
        isFollowing: res.isFollowing,
        followers: res.isFollowing ? prev.followers + 1 : prev.followers - 1
      }));
    } catch (err) {
      alert('Error updating follow status');
    }
  };

  if (loading) return <div className="text-white text-center py-20">Loading profile...</div>;
  if (!profileUser) return <Navigate to="/" />;

  const displayUser = isOwnProfile && user ? user : profileUser;
  // If viewing other user, we might not have their watchlist fully populated with movie objects unless backend expands it.
  // The backend `GET /api/users/:id` returns user object. `watchlist` is likely array of IDs.
  // We need to map those IDs to movies from `movies` context or fetch them.
  // Since `movies` context has all movies, we can filter.
  const watchlistMovies = movies.filter(m => (displayUser.watchlist || []).includes(m.id));
  const userSessions = groupSessions.filter(s => s.hostId === displayUser.id);
  const fullName = `${displayUser.firstName} ${displayUser.lastName}`;

  return (
    <div className="max-w-5xl mx-auto space-y-12">
      {/* Profile Header */}
      <div className="bg-slate-900 rounded-2xl p-8 border border-slate-800 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
        {/* Decorative BG */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-violet-900/20 to-transparent pointer-events-none"></div>

        <div className="relative z-10">
          <img
            src={displayUser.avatarUrl || `https://ui-avatars.com/api/?name=${displayUser.firstName}+${displayUser.lastName}`}
            alt={fullName}
            className={`w-36 h-36 rounded-full border-4 ${displayUser.role === UserRole.PREMIUM ? 'border-amber-400' : 'border-slate-700'} shadow-2xl`}
          />
          {displayUser.role === UserRole.PREMIUM && (
            <div className="absolute -bottom-2 -right-2 bg-amber-400 text-slate-900 p-2.5 rounded-full border-4 border-slate-900 shadow-lg">
              <Crown size={22} fill="currentColor" />
            </div>
          )}
        </div>

        <div className="flex-grow text-center md:text-left z-10 space-y-3">
          <div>
            <h1 className="text-4xl font-bold text-white mb-1">{fullName}</h1>
            <div className="text-violet-400 font-medium">@{displayUser.username}</div>
          </div>

          <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-slate-400">
            <div className="flex items-center gap-1"><Users size={16} className="text-slate-500" /> <strong className="text-white">{stats.followers}</strong> Followers</div>
            <div className="flex items-center gap-1"><UserIcon size={16} className="text-slate-500" /> <strong className="text-white">{stats.following}</strong> Following</div>
            <div className="flex items-center gap-1"><Calendar size={16} className="text-slate-500" /> Joined {new Date().getFullYear()}</div>
          </div>

          <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
            <span className={`px-3 py-1 rounded-full text-xs border font-medium uppercase tracking-wider ${displayUser.role === UserRole.PREMIUM ? 'bg-amber-500/10 text-amber-400 border-amber-500/50' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
              {displayUser.role} Member
            </span>
            {(displayUser.preferences?.favoriteGenres || []).map(g => (
              <span key={g} className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-300 border border-slate-700">{g}</span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 z-10 w-full md:w-auto">
          {!isOwnProfile && user && (
            <button
              onClick={toggleFollow}
              className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-lg ${stats.isFollowing
                ? 'bg-slate-800 text-white border border-slate-700 hover:bg-red-500/10 hover:border-red-500/50 hover:text-red-400'
                : 'bg-violet-600 hover:bg-violet-500 text-white'}`}
            >
              {stats.isFollowing ? <><UserCheck size={18} /> Following</> : <><UserPlus size={18} /> Follow</>}
            </button>
          )}

          {isOwnProfile && displayUser.role !== UserRole.PREMIUM && (
            <button
              onClick={upgradeToPremium}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-900 font-bold rounded-xl shadow-lg shadow-amber-500/20 transition-all"
            >
              <Crown size={18} fill="currentColor" /> Upgrade to Premium
            </button>
          )}
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content (Watchlist) */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Film className="text-violet-400" /> Watchlist <span className="text-sm font-normal text-slate-500 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">{watchlistMovies.length}</span>
            </h2>
          </div>

          {watchlistMovies.length === 0 ? (
            <div className="bg-slate-900 rounded-xl p-12 text-center border border-slate-800 border-dashed">
              <Film className="mx-auto text-slate-600 mb-4" size={48} />
              <h3 className="text-lg font-medium text-slate-300">{isOwnProfile ? "Your watchlist is empty" : "Watchlist is empty"}</h3>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {watchlistMovies.map(movie => (
                <div key={movie.id} className="bg-slate-900 flex rounded-lg overflow-hidden border border-slate-800 group hover:border-violet-500/50 transition-all">
                  <img src={movie.posterUrl} alt={movie.title} className="w-20 object-cover" />
                  <div className="p-3 flex flex-col justify-between flex-grow">
                    <div>
                      <h4 className="font-bold text-white group-hover:text-violet-400 transition-colors line-clamp-1">
                        <Link to={`/movie/${movie.id}`}>{movie.title}</Link>
                      </h4>
                      <span className="text-xs text-slate-400">{movie.runtime} min • {movie.genres?.[0]}</span>
                    </div>
                    {isOwnProfile && (
                      <button onClick={() => removeFromWatchlist(movie.id)} className="text-xs text-red-400 hover:text-red-300 self-end flex items-center gap-1 mt-2">
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar (Sessions & Stats) */}
        <div className="space-y-8">
          {displayUser.role === UserRole.PREMIUM && userSessions.length > 0 && (
            <div className="bg-slate-900/50 rounded-xl p-6 border border-slate-800">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Users size={18} className="text-amber-400" /> Watch Parties</h3>
              <div className="space-y-4">
                {userSessions.map(session => (
                  <div key={session.id} className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                    <div className="font-bold text-white text-sm">{session.movieTitle}</div>
                    <div className="text-xs text-amber-400 mt-1 flex items-center gap-1"><Calendar size={12} /> {new Date(session.scheduledDate).toLocaleDateString()}</div>
                    {isOwnProfile && (
                      <button onClick={() => cancelGroupSession(session.id)} className="text-[10px] text-red-500 hover:text-red-400 mt-2">Cancel Party</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;