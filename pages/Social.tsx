
import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import api from '../services/apiService';
import { User } from '../types';
import { Link } from 'react-router-dom';
import { Search, UserPlus, UserCheck, MessageSquare, Heart, Film, Users, UserMinus, Send, X } from 'lucide-react';

const Social: React.FC = () => {
    const { user, movies } = useStore();
    const [activeTab, setActiveTab] = useState<'feed' | 'discover'>('feed');
    const [feed, setFeed] = useState<any[]>([]);
    const [following, setFollowing] = useState<User[]>([]);

    // Search State
    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);

    // Post State
    const [postContent, setPostContent] = useState('');
    const [selectedMovieId, setSelectedMovieId] = useState('');
    const [tagSearch, setTagSearch] = useState('');
    const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);
    const [feedLoading, setFeedLoading] = useState(false);

    // Initial Fetch
    useEffect(() => {
        if (user) {
            fetchFollowing();
            if (activeTab === 'feed') fetchFeed();
        }
    }, [user, activeTab]);

    // Real-time Search Effect
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery.trim()) {
                handleSearch();
            } else {
                setSearchResults([]);
            }
        }, 300); // 300ms debounce
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const fetchFollowing = async () => {
        if (!user) return;
        try {
            const users = await api.getFollowing(user.id);
            setFollowing(users);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchFeed = () => {
        if (!user) return;
        setFeedLoading(true);
        api.getFeed(user.id)
            .then(data => setFeed(data))
            .finally(() => setFeedLoading(false));
    };

    const handleSearch = async () => {
        if (!searchQuery.trim() || !user) return;
        setIsSearching(true);
        try {
            const results = await api.searchUsers(searchQuery);
            setSearchResults(results.filter(u => u.id !== user.id));
        } catch (err) {
            console.error(err);
        } finally {
            setIsSearching(false);
        }
    };

    const handleToggleFollow = async (targetUserId: string) => {
        if (!user) return;
        try {
            const isAlreadyFollowing = following.some(u => u.id === targetUserId);
            // Optimistic update
            if (isAlreadyFollowing) {
                setFollowing(prev => prev.filter(u => u.id !== targetUserId));
            } else {
                // We need the user object. If it's from search results, find it there.
                const userToAdd = searchResults.find(u => u.id === targetUserId);
                if (userToAdd) setFollowing(prev => [...prev, userToAdd]);
            }

            // API Call
            await api.toggleFollow(targetUserId, user.id);
            // Re-fetch to ensure sync (optional, but safer)
            fetchFollowing();
        } catch (err) {
            console.error("Follow Error", err);
            fetchFollowing(); // Revert on error
        }
    };

    /* ... Feed Actions (Create Post, Like) ... */
    const handleCreatePost = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !postContent.trim()) return;
        try {
            await api.createPost({
                id: `p${Date.now()}`,
                userId: user.id,
                content: postContent,
                movieId: selectedMovieId || undefined
            });
            setPostContent('');
            setSelectedMovieId('');
            fetchFeed();
        } catch (err) {
            alert('Failed to post');
        }
    };

    const handleLike = async (postId: string) => {
        if (!user) return;
        try {
            const res = await api.likePost(postId, user.id);
            setFeed(prev => prev.map(item => {
                if (item.id === postId) {
                    const isLiked = res.liked;
                    return { ...item, likes: isLiked ? (item.likes || 0) + 1 : Math.max((item.likes || 0) - 1, 0), isLiked };
                }
                return item;
            }));
        } catch (err) { console.error(err); }
    };

    const handleToggleComments = (postId: string) => {
        setFeed(prev => prev.map(item => item.id === postId ? { ...item, showComments: !item.showComments } : item));
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-center bg-slate-900/50 p-2 rounded-xl backdrop-blur-sm border border-slate-800">
                <div className="flex gap-2">
                    <button onClick={() => setActiveTab('feed')} className={`px-6 py-2 rounded-lg font-bold transition-all ${activeTab === 'feed' ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>Your Feed</button>
                    <button onClick={() => setActiveTab('discover')} className={`px-6 py-2 rounded-lg font-bold transition-all ${activeTab === 'discover' ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>Find Friends</button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Main Content Area (3 cols) */}
                <div className="lg:col-span-3 space-y-6">
                    {activeTab === 'feed' && (
                        <>
                            {/* Create Post */}
                            <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
                                <form onSubmit={handleCreatePost} className="space-y-4">
                                    <textarea value={postContent} onChange={(e) => setPostContent(e.target.value)} placeholder="What's on your mind? Talk about a movie..." className="w-full bg-slate-800 border-none rounded-lg p-4 text-white placeholder-slate-500 focus:ring-2 focus:ring-violet-500 resize-none h-24" />
                                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-800/50 relative">
                                        <div className="relative">
                                            {selectedMovieId ? (
                                                <div className="flex items-center gap-2 bg-violet-600/20 text-violet-300 px-3 py-1.5 rounded-full border border-violet-500/50 text-sm">
                                                    <Film size={14} />
                                                    <span className="font-bold">{movies.find(m => m.id === selectedMovieId)?.title}</span>
                                                    <button onClick={() => setSelectedMovieId('')} className="hover:text-white transition-colors"><X size={14} /></button>
                                                </div>
                                            ) : (
                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        value={tagSearch}
                                                        onChange={(e) => {
                                                            setTagSearch(e.target.value);
                                                            setIsTagDropdownOpen(true);
                                                        }}
                                                        onFocus={() => setIsTagDropdownOpen(true)}
                                                        placeholder="+ Tag a movie"
                                                        className="bg-slate-950 text-slate-300 text-sm px-3 py-2 rounded-lg border border-slate-700/50 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all w-48 placeholder-slate-600"
                                                    />
                                                    {isTagDropdownOpen && tagSearch && (
                                                        <div className="absolute top-full mt-2 left-0 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden max-h-60 overflow-y-auto custom-scrollbar">
                                                            {movies
                                                                .filter(m => m.title.toLowerCase().includes(tagSearch.toLowerCase()))
                                                                .slice(0, 10)
                                                                .map(m => (
                                                                    <button
                                                                        key={m.id}
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setSelectedMovieId(m.id);
                                                                            setTagSearch('');
                                                                            setIsTagDropdownOpen(false);
                                                                        }}
                                                                        className="w-full text-left flex items-center gap-3 p-2 hover:bg-slate-800 transition-colors border-b border-slate-800/50 last:border-0"
                                                                    >
                                                                        <img src={m.posterUrl} className="w-8 h-12 object-cover rounded bg-slate-800" />
                                                                        <div>
                                                                            <div className="text-sm font-bold text-slate-200 line-clamp-1">{m.title}</div>
                                                                            <div className="text-[10px] text-slate-500">{new Date(m.releaseDate).getFullYear()}</div>
                                                                        </div>
                                                                    </button>
                                                                ))}
                                                            {movies.filter(m => m.title.toLowerCase().includes(tagSearch.toLowerCase())).length === 0 && (
                                                                <div className="p-3 text-center text-slate-500 text-xs italic">No movies found</div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <button type="submit" disabled={!postContent.trim()} className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-bold transition-all shadow-lg hover:shadow-violet-500/20 flex items-center gap-2">
                                            Post <Send size={16} />
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* Feed List */}
                            {feedLoading ? (
                                <div className="text-center py-20 text-slate-500">Loading your feed...</div>
                            ) : feed.length === 0 ? (
                                <div className="text-center py-20 bg-slate-900 rounded-2xl border border-slate-800 border-dashed">
                                    <Users size={48} className="mx-auto text-slate-700 mb-4" />
                                    <h3 className="text-xl font-bold text-white mb-2">Your feed is quiet</h3>
                                    <p className="text-slate-400 mb-6">Follow people or create a post to get started!</p>
                                    <button onClick={() => setActiveTab('discover')} className="text-violet-400 font-bold hover:text-violet-300">Find people to follow →</button>
                                </div>
                            ) : (
                                feed.map(item => <FeedItem key={item.id} item={item} user={user} onLike={handleLike} onToggleComments={handleToggleComments} />)
                            )}
                        </>
                    )}

                    {activeTab === 'discover' && (
                        <div className="space-y-6">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search for users by name or username..."
                                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {searchResults.map(result => {
                                    const isFollowing = following.some(u => u.id === result.id);
                                    return (
                                        <div key={result.id} className="bg-[#13151b] p-4 rounded-xl border border-slate-800 hover:border-violet-500/50 transition-all flex items-center gap-4 group">
                                            <Link to={`/profile/${result.id}`}>
                                                <img src={result.avatarUrl || `https://ui-avatars.com/api/?name=${result.firstName}+${result.lastName}`} className="w-14 h-14 rounded-full object-cover border-2 border-slate-800 group-hover:border-violet-500 transition-colors" alt={result.username} />
                                            </Link>
                                            <div className="flex-grow min-w-0">
                                                <Link to={`/profile/${result.id}`} className="font-bold text-white block truncate hover:text-violet-400">{result.firstName} {result.lastName}</Link>
                                                <div className="text-slate-500 text-sm truncate">@{result.username}</div>
                                            </div>
                                            <button
                                                onClick={() => handleToggleFollow(result.id)}
                                                className={`p-2 rounded-lg transition-colors ${isFollowing ? 'bg-slate-800 text-slate-400 hover:bg-red-500/20 hover:text-red-400' : 'bg-violet-600 text-white hover:bg-violet-500'}`}
                                                title={isFollowing ? "Unfollow" : "Follow"}
                                            >
                                                {isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}
                                            </button>
                                        </div>
                                    );
                                })}
                                {searchResults.length === 0 && searchQuery && !isSearching && (
                                    <div className="col-span-full text-center py-8 text-slate-500">No users found.</div>
                                )}
                                {!searchQuery && activeTab === 'discover' && (
                                    <div className="col-span-full text-center py-12 text-slate-600 italic">Start typing to find new friends...</div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar (1 col) */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 sticky top-4">
                        <h3 className="font-bold text-slate-200 mb-4 flex items-center gap-2">
                            <Users size={18} className="text-violet-500" /> Your Friends
                        </h3>
                        {following.length === 0 ? (
                            <div className="text-sm text-slate-500">You aren't following anyone yet.</div>
                        ) : (
                            <div className="space-y-3 custom-scrollbar max-h-[calc(100vh-200px)] overflow-y-auto pr-1">
                                {following.map(f => (
                                    <Link key={f.id} to={`/profile/${f.id}`} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition-colors group">
                                        <div className="relative">
                                            <img src={f.avatarUrl || `https://ui-avatars.com/api/?name=${f.username}`} className="w-10 h-10 rounded-full border border-slate-700 group-hover:border-violet-500 transition-colors" />
                                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900"></div>
                                        </div>
                                        <div className="overflow-hidden">
                                            <div className="text-sm font-bold text-slate-300 truncate group-hover:text-white transition-colors">{f.username}</div>
                                            <div className="text-xs text-slate-600 truncate">Online</div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

/* FeedItem Component (Unchanged mostly, just re-adding) */
const FeedItem: React.FC<{ item: any, user: any, onLike: (id: string) => void, onToggleComments: (id: string) => void }> = ({ item, user, onLike, onToggleComments }) => {
    const [comments, setComments] = useState<any[]>([]);
    const [newComment, setNewComment] = useState('');
    const [loadingComments, setLoadingComments] = useState(false);

    useEffect(() => {
        if (item.showComments && item.type === 'post') {
            setLoadingComments(true);
            api.getComments(item.id)
                .then(setComments)
                .finally(() => setLoadingComments(false));
        }
    }, [item.showComments, item.id, item.type]);

    const handleAddComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim() || !user) return;
        try {
            const comment = await api.addPostComment(item.id, user.id, newComment);
            setComments(prev => [...prev, comment]);
            setNewComment('');
        } catch (err) { console.error(err); }
    };

    return (
        <div className="bg-[#13151b] rounded-xl p-6 border border-slate-800 flex gap-4 hover:border-slate-700 transition-colors">
            <Link to={`/profile/${item.userId}`}>
                <img src={item.avatarUrl || `https://ui-avatars.com/api/?name=${item.userName}`} alt={item.userName} className="w-12 h-12 rounded-full border border-slate-700 object-cover" />
            </Link>
            <div className="flex-grow">
                <div className="flex justify-between items-start">
                    <div>
                        <Link to={`/profile/${item.userId}`} className="font-bold text-white hover:text-violet-400 transition-colors">{item.userName}</Link>
                        <div className="text-slate-500 text-sm">
                            {item.type === 'review' ? 'reviewed' : 'posted about'}
                            {item.movieTitle ? (
                                <Link to={`/movie/${item.movieId}`} className="text-slate-300 font-medium hover:text-white ml-1">{item.movieTitle}</Link>
                            ) : (
                                <span className="text-slate-400 ml-1">something</span>
                            )}
                        </div>
                    </div>
                    <span className="text-xs text-slate-600">{new Date(item.timestamp).toLocaleDateString()}</span>
                </div>

                {item.posterUrl && (
                    <Link to={`/movie/${item.movieId}`} className="block mt-4 mb-4 w-32 rounded-lg overflow-hidden border border-slate-800 shadow-lg hover:ring-2 hover:ring-violet-500 transition-all">
                        <img src={item.posterUrl} alt={item.movieTitle} className="w-full object-cover" />
                    </Link>
                )}

                <p className="text-slate-300 mt-2 leading-relaxed bg-slate-900/50 p-4 rounded-lg border border-slate-800/50">
                    {item.content}
                </p>

                <div className="flex items-center gap-4 mt-4 text-sm">
                    {item.type === 'review' && (
                        <div className="flex items-center gap-1 text-slate-400 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                            <Film size={14} className="text-violet-500" /> Review
                        </div>
                    )}
                    {item.type === 'post' && (
                        <>
                            <button onClick={() => onLike(item.id)} className={`flex items-center gap-1 transition-colors ${item.isLiked ? 'text-red-500' : 'text-slate-400 hover:text-red-400'}`}>
                                <Heart size={16} className={item.isLiked ? "fill-red-500" : ""} /> {item.likes || 0}
                            </button>
                            <button onClick={() => onToggleComments(item.id)} className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors">
                                <MessageSquare size={16} /> {item.commentCount || 0} Comments
                            </button>
                        </>
                    )}
                </div>

                {item.showComments && (
                    <div className="mt-4 pt-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2">
                        <div className="space-y-3 mb-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                            {loadingComments ? (<div className="text-xs text-slate-500">Loading comments...</div>) : comments.length === 0 ? (<div className="text-xs text-slate-500">No comments yet.</div>) : (
                                comments.map(c => (
                                    <div key={c.id} className="flex gap-2">
                                        <img src={c.avatarUrl || `https://ui-avatars.com/api/?name=${c.username}`} className="w-6 h-6 rounded-full" />
                                        <div className="bg-slate-800 rounded-lg p-2 flex-grow">
                                            <div className="flex justify-between items-baseline mb-1">
                                                <span className="text-xs font-bold text-slate-300">{c.username}</span>
                                                <span className="text-[10px] text-slate-600">{new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                            <p className="text-sm text-slate-300">{c.content}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        <form onSubmit={handleAddComment} className="flex gap-2">
                            <input type="text" value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Write a comment..." className="flex-grow bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-violet-500" />
                            <button type="submit" className="text-violet-400 font-bold text-sm hover:text-white disabled:opacity-50" disabled={!newComment.trim()}>Post</button>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Social;
