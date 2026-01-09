import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Link } from 'react-router-dom';
import { MessageSquare, Users, Search, TrendingUp, Clock } from 'lucide-react';

const Community: React.FC = () => {
  const { discussions, movies } = useStore();
  const [searchTerm, setSearchTerm] = useState('');

  const enrichedDiscussions = useMemo(() => {
    return discussions.map(d => {
      const movie = movies.find(m => m.id === d.movieId);
      return {
        ...d,
        movieTitle: movie ? movie.title : 'Unknown Movie',
        posterUrl: movie?.posterUrl,
        lastActive: d.comments.length > 0
          ? d.comments[d.comments.length - 1].timestamp
          : 'New'
      };
    }).filter(d =>
      d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.movieTitle.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [discussions, movies, searchTerm]);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Users className="text-violet-400" size={32} />
            Community Hub
          </h1>
          <p className="text-slate-400 mt-2">Join the conversation about cinema's finest details.</p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Search discussions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-full pl-10 pr-4 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Feed */}
        <div className="lg:col-span-3 space-y-4">
          {enrichedDiscussions.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
              <MessageSquare className="mx-auto text-slate-600 mb-4" size={48} />
              <h3 className="text-lg font-medium text-slate-300">No discussions found</h3>
              <p className="text-slate-500">Be the first to start a thread on a movie page!</p>
            </div>
          ) : (
            enrichedDiscussions.map(thread => (
              <Link
                to={`/movie/${thread.movieId}?tab=discussion&discussionId=${thread.id}`}
                key={thread.id}
                className="block bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-violet-500/50 hover:shadow-lg transition-all group"
              >
                <div className="flex gap-4">
                  <img
                    src={thread.posterUrl}
                    alt={thread.movieTitle}
                    className="w-12 h-16 object-cover rounded bg-slate-800 flex-shrink-0"
                  />
                  <div className="flex-grow">
                    <h3 className="text-lg font-semibold text-white group-hover:text-violet-400 transition-colors mb-1">
                      {thread.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-medium text-slate-300">in {thread.movieTitle}</span>
                      <span>•</span>
                      <span>by {thread.userName}</span>
                    </div>

                    <div className="mt-4 flex items-center gap-6 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <MessageSquare size={14} /> {thread.comments.length} replies
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock size={14} /> Last active: {thread.lastActive !== 'New' ? new Date(thread.lastActive).toLocaleDateString() : 'Just now'}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-violet-400" /> Trending Movies
            </h3>
            <div className="space-y-4">
              {(() => {
                // Calculate trending based on discussion activity
                const discussionCounts: Record<string, number> = {};
                discussions.forEach(d => { discussionCounts[d.movieId] = (discussionCounts[d.movieId] || 0) + 1; });

                const trending = Object.keys(discussionCounts)
                  .sort((a, b) => discussionCounts[b] - discussionCounts[a])
                  .slice(0, 5)
                  .map(id => movies.find(m => m.id === id))
                  .filter(Boolean);

                // Fallback if no discussions: Show top rated
                const displayMovies = trending.length > 0 ? trending : movies.slice(0, 5);

                return displayMovies.map((movie: any) => (
                  <Link key={movie.id} to={`/movie/${movie.id}`} className="flex items-center gap-3 group">
                    <img src={movie.posterUrl} className="w-10 h-14 object-cover rounded bg-slate-800" alt={movie.title} />
                    <div className="overflow-hidden">
                      <div className="text-sm font-bold text-slate-300 group-hover:text-violet-400 truncate transition-colors">
                        {movie.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {discussionCounts[movie.id] ? `${discussionCounts[movie.id]} discussions` : 'Popular now'}
                      </div>
                    </div>
                  </Link>
                ));
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Community;
