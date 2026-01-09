import React, { useState, useEffect, useRef } from 'react';
import { useParams, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { api } from '../services/apiService';
import AspectRadarChart from '../components/AspectRadarChart';
import RatingModal from '../components/RatingModal';
import GroupWatchModal from '../components/GroupWatchModal';
import VibeMeter from '../components/VibeMeter';
import {
  Play, Plus, Check, MessageSquare, Star, Clock, Calendar,
  Users, Crown, Trash2, Eye, Bookmark, Info, ChevronRight, Send, ExternalLink, X, MapPin, Film
} from 'lucide-react';
import { AspectRating, UserRole, VibeType } from '../types';

const MovieDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    movies, user, reviews, addReview, deleteReview,
    addToWatchlist, removeFromWatchlist,
    discussions, addDiscussion, deleteDiscussion, addComment
  } = useStore();

  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isGroupWatchModalOpen, setIsGroupWatchModalOpen] = useState(false);
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'analysis' | 'reviews' | 'discussion'>('overview');
  const [newDiscussionTitle, setNewDiscussionTitle] = useState('');
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});

  // Refs for scrolling
  const discussionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const movie = movies.find(m => m.id === id);

  const viewLoggedParams = useRef<string | null>(null);

  // Track View & Time Spent
  useEffect(() => {
    if (id && viewLoggedParams.current !== id) {
      viewLoggedParams.current = id;
      // 1. Increment View Count
      api.incrementView(id).catch(console.error);

      // 2. Track Time Spent
      const startTime = Date.now();
      return () => {
        const durationSeconds = Math.round((Date.now() - startTime) / 1000);
        // Only log meaningful visits (> 2 seconds)
        if (durationSeconds > 2) {
          // Use fetch directly for keepalive support on unmount
          const user = localStorage.getItem('diditslap_session');
          const userId = user ? JSON.parse(user).id : null;

          if (userId) {
            fetch('http://localhost:5000/api/analytics/time', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-user-id': userId
              },
              body: JSON.stringify({ movieId: id, durationSeconds }),
              keepalive: true
            }).catch(err => console.error("Failed to log time:", err));
          }
        }
      };
    }
  }, [id]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    const discussionId = params.get('discussionId');

    if (tabParam === 'discussion') {
      setActiveTab('discussion');
      // Scroll to specific discussion if ID is present
      if (discussionId) {
        setTimeout(() => {
          const element = discussionRefs.current[discussionId];
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ring-2', 'ring-violet-500', 'ring-offset-2', 'ring-offset-slate-900');
            setTimeout(() => {
              element.classList.remove('ring-2', 'ring-violet-500', 'ring-offset-2', 'ring-offset-slate-900');
            }, 2000);
          }
        }, 300); // Slight delay to ensure tab content renders
      }
    }
  }, [location.search, activeTab]); // Dependencies


  if (!movie) return <Navigate to="/" />;

  const movieReviews = reviews.filter(r => r.movieId === movie.id);
  const movieDiscussions = discussions.filter(d => d.movieId === movie.id);
  const isInWatchlist = user?.watchlist.includes(movie.id);
  const isPremium = user?.role === UserRole.PREMIUM;
  const isAdmin = user?.role === UserRole.ADMIN;

  const userReview = reviews.find(r => r.movieId === movie.id && r.userId === user?.id);

  const getUserAvgRating = (aspects: AspectRating) => {
    const values = Object.values(aspects);
    return (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1);
  };

  const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
      const match = url.match(regExp);
      if (match && match[2] && match[2].length === 11) {
        const origin = window.location.origin;
        return `https://www.youtube.com/embed/${match[2]}?autoplay=1&origin=${encodeURIComponent(origin)}&rel=0`;
      }
    } catch (e) {
      console.error("Invalid YouTube URL:", url);
    }
    return '';
  };

  const handleRateClick = () => {
    if (new Date(movie.releaseDate) > new Date() && !userReview) {
      alert("This movie hasn't been released yet! You can rate it once it's out.");
      return;
    }
    if (!user) {
      if (window.confirm("You must be signed in to rate movies. Would you like to sign in now?")) {
        navigate('/auth');
      }
      return;
    }
    setIsRatingModalOpen(true);
  };

  const handleRatingSubmit = (aspects: AspectRating, content: string, vibe: VibeType) => {
    addReview(movie.id, content, aspects, vibe);
  };

  const handleDiscussionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDiscussionTitle.trim()) {
      addDiscussion(movie.id, newDiscussionTitle);
      setNewDiscussionTitle('');
    }
  };

  const handleReplyChange = (threadId: string, value: string) => {
    setReplyInputs(prev => ({ ...prev, [threadId]: value }));
  };

  const handleReplySubmit = (threadId: string) => {
    const content = replyInputs[threadId];
    if (content && content.trim()) {
      addComment(threadId, content);
      setReplyInputs(prev => ({ ...prev, [threadId]: '' }));
    }
  };

  const TabButton = ({ id, label, icon }: { id: typeof activeTab, label: string, icon?: React.ReactNode }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${activeTab === id
        ? 'border-violet-500 text-white'
        : 'border-transparent text-slate-400 hover:text-slate-200'
        }`}
    >
      {icon} {label}
    </button>
  );

  return (
    <div className="animate-fade-in -mt-8 bg-[#0B0D14] min-h-screen pb-12">

      <div className="relative w-full h-[600px] group">
        <div className="absolute inset-0">
          <img src={movie.backdropUrl} alt={movie.title} className="w-full h-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D14] via-[#0B0D14]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D14]/80 via-transparent to-transparent" />
        </div>

        {movie.trailerUrl && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20 pointer-events-none">
            <div onClick={() => setIsTrailerOpen(true)} className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30 shadow-2xl hover:scale-110 transition-transform cursor-pointer pointer-events-auto">
              <Play size={40} className="ml-2 text-white fill-white" />
            </div>
          </div>
        )}

        <div className="absolute bottom-0 left-0 w-full px-4 md:px-12 pb-12 z-30 pointer-events-none">
          <div className="flex flex-col md:flex-row gap-8 items-end">
            <div className="hidden md:block w-56 shrink-0 rounded-xl overflow-hidden shadow-2xl border border-slate-700/50 pointer-events-auto">
              <img src={movie.posterUrl} alt={movie.title} className="w-full h-auto" />
            </div>

            <div className="flex-grow space-y-6 mb-2 pointer-events-auto">
              <div>
                <div className="flex items-center gap-3 text-sm text-slate-300 mb-2 font-medium">
                  <span className="bg-slate-800/80 px-2 py-0.5 rounded text-xs uppercase tracking-wide">Movie</span>
                  <span>•</span>
                  <span>{new Date(movie.releaseDate).getFullYear()}</span>
                  <span>•</span>
                  <span>{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>
                </div>
                <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-none mb-4">{movie.title}</h1>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
                <div><div className="text-slate-500 text-xs mb-1">Director</div><div className="text-slate-200 font-medium">{movie.director}</div></div>
                <div><div className="text-slate-500 text-xs mb-1">Country</div><div className="text-slate-200 font-medium">{movie.country || 'USA'}</div></div>
                <div><div className="text-slate-500 text-xs mb-1">Language</div><div className="text-slate-200 font-medium">{movie.language}</div></div>
                <div><div className="text-slate-500 text-xs mb-1">Rating</div><div className="text-slate-200 font-medium">{movie.ageRating || '16+'}</div></div>
              </div>
            </div>

            <div className="flex flex-col gap-3 shrink-0 w-full md:w-auto pointer-events-auto">
              <button
                onClick={handleRateClick}
                disabled={new Date(movie.releaseDate) > new Date() && !userReview}
                className={`flex items-center justify-center gap-2 px-8 py-3.5 rounded-full font-semibold shadow-lg transition-all hover:scale-105 ${new Date(movie.releaseDate) > new Date() && !userReview
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : userReview
                    ? 'bg-[#1A1D26] border border-violet-500 text-violet-400 hover:bg-violet-500/10'
                    : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:to-fuchsia-500 text-white shadow-violet-900/40'
                  }`}
              >
                {new Date(movie.releaseDate) > new Date() && !userReview ? (
                  <><Clock size={20} /> Coming Soon</>
                ) : userReview ? (
                  <><Star size={20} fill="currentColor" /><span>Your Rating: <span className="font-bold text-white ml-1">{getUserAvgRating(userReview.aspects)}</span></span></>
                ) : (
                  <><Star size={20} /> Rate This Movie</>
                )}
              </button>
              <button onClick={() => isInWatchlist ? removeFromWatchlist(movie.id) : addToWatchlist(movie.id)} className={`flex items-center justify-center gap-2 px-8 py-3.5 rounded-full font-semibold transition-all border border-slate-700 hover:border-slate-500 ${isInWatchlist ? 'bg-slate-800 text-white' : 'bg-[#1A1D26] text-slate-200 hover:bg-[#232732]'}`}>
                {isInWatchlist ? <Check size={20} /> : <Bookmark size={20} />}{isInWatchlist ? 'In Collection' : 'Add to Collection'}
              </button>
              {isPremium && (<button onClick={() => setIsGroupWatchModalOpen(true)} className="flex items-center justify-center gap-2 bg-[#1A1D26] hover:bg-[#232732] text-amber-400 border border-slate-700 hover:border-amber-500/50 px-8 py-3.5 rounded-full font-semibold transition-all"><Users size={20} /> Watch Party</button>)}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-12 max-w-[1600px] mx-auto mt-8">
        <div className="flex gap-6 border-b border-slate-800 mb-8 overflow-x-auto scrollbar-hide">
          <TabButton id="overview" label="Overview" />
          <TabButton id="analysis" label="Aspect Analysis" />
          <TabButton id="reviews" label="Reviews" />
          <TabButton id="discussion" label="Discussions" />
        </div>

        <div className="min-h-[400px]">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 animate-fade-in">
              <div className="lg:col-span-2 space-y-10">
                <section>
                  <h3 className="text-xl font-semibold text-white mb-4">Overview</h3>
                  <p className="text-slate-400 leading-relaxed text-lg">{movie.overview}</p>
                  <div className="flex flex-wrap gap-2 mt-6">
                    {(movie.genres || []).map(g => (<span key={g} className="bg-[#1A1D26] border border-slate-800 hover:border-slate-600 text-slate-300 px-4 py-1.5 rounded-full text-sm transition-colors cursor-default">{g}</span>))}
                  </div>
                </section>
                <section>
                  <div className="flex justify-between items-end mb-6">
                    <h3 className="text-xl font-semibold text-white">Cast</h3>
                    <button className="text-violet-400 text-sm flex items-center gap-1 hover:text-violet-300">See all <ChevronRight size={14} /></button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                    {(movie.cast || []).map((actor, index) => (
                      <div key={index} className="flex flex-col items-center text-center group">
                        <div className="w-24 h-24 rounded-full overflow-hidden mb-3 border-2 border-transparent group-hover:border-violet-500 transition-all shadow-lg">
                          <img src={`https://ui-avatars.com/api/?name=${actor.replace(' ', '+')}&background=1e293b&color=cbd5e1&size=128`} alt={actor} className="w-full h-full object-cover" />
                        </div>
                        <div className="text-slate-200 font-medium text-sm">{actor}</div>
                        <div className="text-slate-500 text-xs mt-0.5">Character Name</div>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="bg-[#13151b] rounded-xl p-6 border border-slate-800">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div><div className="text-slate-500 text-xs uppercase mb-2">Writer</div><div className="text-white font-medium">{movie.writer}</div></div>
                    <div><div className="text-slate-500 text-xs uppercase mb-2">Production</div><div className="text-white font-medium">{movie.productionCompany}</div></div>
                    <div><div className="text-slate-500 text-xs uppercase mb-2">Release Date</div><div className="text-white font-medium">{new Date(movie.releaseDate).toLocaleDateString()}</div></div>
                    <div><div className="text-slate-500 text-xs uppercase mb-2">Popularity</div><div className="text-green-400 font-medium flex items-center gap-1"><TrendingUpIcon /> Top 10%</div></div>
                  </div>
                </section>
              </div>
              <div className="space-y-6">
                <VibeMeter counts={movie.vibeCounts || { slappedHard: 0, worthTheSlap: 0, softSlap: 0, missedTheSlap: 0 }} />
                <div className="bg-[#13151b] p-6 rounded-xl border border-slate-800">
                  <h4 className="text-white font-bold mb-4 flex items-center gap-2">Aspect Chart</h4>
                  <div className="h-48 relative"><AspectRadarChart ratings={movie.averageAspects || { story: 0, acting: 0, music: 0, direction: 0, cinematography: 0, remaining: 0, emotionalImpact: 0, rewatchValue: 0 }} height={200} /></div>
                </div>

                {/* Watch Now Section */}
                {movie.platforms && movie.platforms.length > 0 && (
                  <div className="bg-[#13151b] p-6 rounded-xl border border-slate-800">
                    <h4 className="text-white font-bold mb-4 flex items-center gap-2"><Film size={18} className="text-violet-400" /> Watch Now</h4>
                    <div className="space-y-3">
                      {movie.platforms.map((platform, idx) => (
                        <a
                          key={idx}
                          href={platform.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-4 bg-[#1A1D26] p-3 rounded-lg border border-slate-700 hover:border-violet-500/50 hover:bg-slate-800 transition-all group"
                        >
                          <div className="w-10 h-10 rounded bg-black flex items-center justify-center overflow-hidden flex-shrink-0">
                            {platform.logoUrl ? (
                              <img src={platform.logoUrl} alt={platform.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-bold text-slate-500">{platform.name.charAt(0)}</span>
                            )}
                          </div>
                          <div className="flex-grow">
                            <div className="font-bold text-slate-200 group-hover:text-white">{platform.name}</div>
                            <div className="text-[10px] text-slate-500">Stream in HD</div>
                          </div>
                          <ExternalLink size={16} className="text-slate-500 group-hover:text-violet-400" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'analysis' && (
            <div className="animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-12 items-center max-w-5xl mx-auto py-8">
              <div className="bg-[#13151b] p-8 rounded-2xl border border-slate-800 shadow-2xl relative aspect-square flex items-center justify-center">
                <div className="w-full h-full"><AspectRadarChart ratings={movie.averageAspects || { story: 0, acting: 0, music: 0, direction: 0, cinematography: 0, remaining: 0, emotionalImpact: 0, rewatchValue: 0 }} height={400} /></div>
              </div>
              <div className="space-y-6">
                <h3 className="text-3xl font-bold text-white">Detailed Breakdown</h3>
                <p className="text-slate-400 text-lg">How the community rates <strong>{movie.title}</strong> across cinematic dimensions.</p>
                <div className="space-y-4 mt-6">
                  {(Object.entries(movie.averageAspects || { story: 0, acting: 0, music: 0, direction: 0, cinematography: 0, remaining: 0, emotionalImpact: 0, rewatchValue: 0 }) as [keyof AspectRating, number][]).sort((a, b) => b[1] - a[1]).map(([key, score]) => (
                    <div key={key} className="bg-[#1A1D26] p-4 rounded-lg flex items-center justify-between group hover:border-l-4 hover:border-violet-500 transition-all border border-transparent">
                      <div><span className="text-slate-300 font-medium capitalize block">{key.replace(/([A-Z])/g, ' $1').trim()}</span><div className="w-48 h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden"><div className="h-full bg-violet-500" style={{ width: `${score * 10}%` }}></div></div></div>
                      <span className="text-xl font-bold text-white">{score.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="max-w-4xl mx-auto animate-fade-in space-y-6">
              <div className="flex justify-between items-center mb-8"><h3 className="text-2xl font-bold text-white">Community Reviews</h3><button onClick={handleRateClick} className="bg-slate-800 text-white border border-slate-700 hover:bg-slate-700 px-4 py-2 rounded-lg font-medium text-sm transition-colors">Write a Review</button></div>
              {movieReviews.length === 0 ? (<div className="text-center py-16 bg-[#13151b] rounded-xl border border-dashed border-slate-800"><p className="text-slate-500 text-lg">No reviews yet.</p></div>) : (
                movieReviews.map(review => (
                  <div key={review.id} className="bg-[#13151b] p-6 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3"><div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center font-bold text-violet-400">{review.userName.charAt(0)}</div><div><div className="font-bold text-white flex items-center gap-2">{review.userName}{review.userRole === UserRole.PREMIUM && <Crown size={12} className="text-amber-400" fill="currentColor" />}</div><div className="text-xs text-slate-500">{new Date(review.timestamp).toLocaleDateString()}</div></div></div>
                      {isAdmin && (<button onClick={() => deleteReview(review.id)} className="text-red-500 hover:text-red-400"><Trash2 size={16} /></button>)}
                    </div>
                    <p className="text-slate-300 leading-relaxed mb-4">{review.content}</p>
                    <div className="flex gap-2 flex-wrap">{Object.entries(review.aspects).slice(0, 3).map(([k, v]) => (<span key={k} className="bg-slate-900 px-2 py-1 rounded text-xs text-slate-400 border border-slate-800 capitalize">{k}: <span className="text-white font-bold">{v}</span></span>))}<span className="bg-slate-900 px-2 py-1 rounded text-xs text-slate-400 border border-slate-800 capitalize flex items-center gap-1">Vibe: <span className="text-white font-bold">{review.vibe.replace(/([A-Z])/g, ' $1').trim()}</span></span></div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'discussion' && (
            <div className="max-w-4xl mx-auto animate-fade-in space-y-8">
              <div className="bg-[#13151b] p-6 rounded-xl border border-slate-800"><h3 className="text-lg font-bold text-white mb-4">Start a Discussion</h3>{user ? (<form onSubmit={handleDiscussionSubmit} className="flex gap-4"><input type="text" value={newDiscussionTitle} onChange={(e) => setNewDiscussionTitle(e.target.value)} placeholder="e.g., The ending explained..." className="flex-grow bg-[#0B0D14] border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-violet-500 transition-colors" /><button type="submit" className="bg-violet-600 text-white px-6 rounded-lg font-bold hover:bg-violet-500 transition-colors">Post</button></form>) : (<p className="text-slate-500">Please log in to participate in discussions.</p>)}</div>
              <div className="space-y-4">
                {movieDiscussions.map(thread => (
                  <div
                    key={thread.id}
                    ref={el => (discussionRefs.current[thread.id] = el)}
                    className="bg-[#13151b] rounded-xl border border-slate-800 overflow-hidden transition-all duration-300"
                  >
                    <div className="p-4 bg-[#1A1D26] border-b border-slate-800 flex justify-between items-center"><h4 className="font-bold text-white flex items-center gap-2"><MessageSquare size={18} className="text-slate-400" /> {thread.title}</h4>{isAdmin && <button onClick={() => deleteDiscussion(thread.id)} className="text-red-500"><Trash2 size={16} /></button>}</div>
                    <div className="p-4 space-y-4 max-h-96 overflow-y-auto custom-scrollbar">{thread.comments.length > 0 ? thread.comments.map(c => (<div key={c.id} className="flex gap-3"><div className="w-8 h-8 rounded-full bg-slate-700 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white">{c.userName.charAt(0)}</div><div><div className="text-sm font-bold text-slate-300">{c.userName}</div><p className="text-slate-400 text-sm mt-0.5">{c.content}</p></div></div>)) : (<p className="text-slate-600 italic text-sm">No comments yet.</p>)}</div>
                    {user && (<div className="p-4 bg-[#0B0D14] border-t border-slate-800 flex gap-2"><input type="text" placeholder="Write a reply..." value={replyInputs[thread.id] || ''} onChange={(e) => handleReplyChange(thread.id, e.target.value)} className="flex-grow bg-transparent text-sm text-white focus:outline-none placeholder-slate-600" onKeyDown={(e) => e.key === 'Enter' && handleReplySubmit(thread.id)} /><button onClick={() => handleReplySubmit(thread.id)} className="text-slate-400 hover:text-white"><Send size={18} /></button></div>)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <RatingModal isOpen={isRatingModalOpen} onClose={() => setIsRatingModalOpen(false)} onSubmit={handleRatingSubmit} movieTitle={movie.title} initialAspects={userReview?.aspects} initialReview={userReview?.content} initialVibe={userReview?.vibe} />
      <GroupWatchModal isOpen={isGroupWatchModalOpen} onClose={() => setIsGroupWatchModalOpen(false)} movieId={movie.id} movieTitle={movie.title} />

      {isTrailerOpen && movie.trailerUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-5xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
            <button onClick={() => setIsTrailerOpen(false)} className="absolute top-4 right-4 z-10 p-2 bg-black/50 text-white rounded-full hover:bg-white/20 transition-colors"><X size={24} /></button>
            <iframe src={getYouTubeEmbedUrl(movie.trailerUrl)} title={`${movie.title} Trailer`} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"></iframe>
          </div>
        </div>
      )}
    </div>
  );
};

const TrendingUpIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
)

export default MovieDetail;