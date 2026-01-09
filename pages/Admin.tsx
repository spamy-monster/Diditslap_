
import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { UserRole, Movie, StreamingPlatform, User } from '../types';
import { Navigate } from 'react-router-dom';
import { api } from '../services/apiService';
import {
  Plus, Film, Trash2, Search, Pencil, X, Users, Info,
  Calendar, Globe, ShieldCheck, Mail, Database,
  Settings, Clapperboard, Languages, Briefcase, UserPlus, Crown,
  UserX, UserMinus, TrendingUp, Filter, ChevronLeft, ChevronRight, Star, Clock, MessageSquare
} from 'lucide-react';

type AdminTab = 'library' | 'users' | 'premium-users' | 'analytics' | 'editors-choice';

const Admin: React.FC = () => {
  const { user, addMovie, updateMovie, movies, deleteMovie } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [editorsChoiceIds, setEditorsChoiceIds] = useState<string[]>([]);
  const [editorMovies, setEditorMovies] = useState<any[]>([]); // Full objects for management

  // -- Pagination & Filter State --
  const ITEMS_PER_PAGE = 25;
  const [currentPage, setCurrentPage] = useState(1);

  // Advanced Filters
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [minScore, setMinScore] = useState<number>(0);
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [language, setLanguage] = useState('All');
  const [sortBy, setSortBy] = useState<'popularity' | 'score' | 'releaseDate'>('popularity');

  const allGenres = useMemo(() => Array.from(new Set(movies.flatMap(m => m.genres))).sort(), [movies]);
  const allLanguages = ['All', 'English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam'];

  const initialFormState = {
    title: '',
    posterUrl: '',
    backdropUrl: '',
    overview: '',
    releaseDate: '',
    genres: '',
    runtime: '',
    language: 'English',
    director: '',
    writer: '',
    cast: '',
    crew: '',
    productionCompany: '',
    country: '',
    ageRating: '',
    trailerUrl: ''
  };

  const [formData, setFormData] = useState(initialFormState);
  const [platforms, setPlatforms] = useState<StreamingPlatform[]>([{ name: '', url: '', logoUrl: '' }]);

  useEffect(() => {
    if (activeTab === 'users' || activeTab === 'premium-users') {
      api.getUsers().then(data => {
        console.log("Fetched Users:", data);
        setAllUsers(data);
      }).catch(console.error);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'library') {
      api.getEditorsChoiceIds().then(setEditorsChoiceIds).catch(console.error);
    }
    if (activeTab === 'editors-choice') {
      api.getEditorsChoice().then(setEditorMovies).catch(console.error);
    }
  }, [activeTab]);

  if (!user || user.role !== UserRole.ADMIN) {
    return <Navigate to="/" />;
  }

  // -- Filter Helpers --
  const handleGenreToggle = (genre: string) => {
    setSelectedGenres(prev => prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedGenres([]);
    setMinScore(0);
    setYearFrom('');
    setYearTo('');
    setLanguage('All');
    setSortBy('popularity');
    setCurrentPage(1);
  };

  const toggleEditorsChoice = async (movieId: string) => {
    const isSelected = editorsChoiceIds.includes(movieId);
    try {
      if (isSelected) {
        await api.removeFromEditorsChoice(movieId);
        setEditorsChoiceIds(prev => prev.filter(id => id !== movieId));
      } else {
        await api.addToEditorsChoice(movieId);
        setEditorsChoiceIds(prev => [...prev, movieId]);
      }
    } catch (error) {
      console.error("Failed to toggle editor choice", error);
      alert("Failed to update Editor's Choice status.");
    }
  };

  const filteredMovies = useMemo(() => {
    let result = movies;

    // 1. Text Search
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(m =>
        (m.title || '').toLowerCase().includes(lowerQuery) ||
        m.genres.some(g => (g || '').toLowerCase().includes(lowerQuery)) ||
        (m.director || '').toLowerCase().includes(lowerQuery)
      );
    }

    // 2. Genres (AND logic)
    if (selectedGenres.length > 0) {
      result = result.filter(m => selectedGenres.every(g => m.genres.includes(g)));
    }

    // 3. Min Score
    if (minScore > 0) result = result.filter(m => m.overallScore >= minScore);

    // 4. Year Range
    if (yearFrom) result = result.filter(m => new Date(m.releaseDate).getFullYear() >= parseInt(yearFrom));
    if (yearTo) result = result.filter(m => new Date(m.releaseDate).getFullYear() <= parseInt(yearTo));

    // 5. Language
    const LANGUAGE_MAP: Record<string, string> = { 'English': 'en', 'Hindi': 'hi', 'Tamil': 'ta', 'Telugu': 'te', 'Kannada': 'kn', 'Malayalam': 'ml' };
    if (language !== 'All') {
      const code = LANGUAGE_MAP[language] || language.toLowerCase();
      // Simple check, in real app usage match codes more robustly
      result = result.filter(m => (m.language || '').toLowerCase().startsWith(code) || m.language === language);
    }

    // -- Sorting --
    result = [...result].sort((a, b) => {
      if (sortBy === 'score') return b.overallScore - a.overallScore;
      if (sortBy === 'releaseDate') return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
      return b.voteCount - a.voteCount; // Popularity
    });

    return result;
  }, [movies, searchQuery, selectedGenres, minScore, yearFrom, yearTo, language, sortBy]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredMovies.length / ITEMS_PER_PAGE);
  const paginatedMovies = filteredMovies.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const filteredUsers = useMemo(() => {
    if (!searchQuery) return allUsers;
    return allUsers.filter(u =>
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [allUsers, searchQuery]);

  const handleEditClick = (movie: Movie) => {
    setEditingId(movie.id);
    setIsAddingNew(false);
    setFormData({
      title: movie.title,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      overview: movie.overview,
      releaseDate: movie.releaseDate,
      genres: movie.genres.join(', '),
      runtime: movie.runtime.toString(),
      language: movie.language,
      director: movie.director,
      writer: movie.writer,
      cast: movie.cast.join(', '),
      crew: (movie.crew || []).join(', '),
      productionCompany: movie.productionCompany,
      country: movie.country || '',
      ageRating: movie.ageRating || '',
      trailerUrl: movie.trailerUrl || ''
    });

    setPlatforms(movie.platforms?.length ? [...movie.platforms] : [{ name: '', url: '', logoUrl: '' }]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setIsAddingNew(false);
    setFormData(initialFormState);
    setPlatforms([{ name: '', url: '', logoUrl: '' }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const movieData: Movie = {
      id: editingId ? editingId : `m${Date.now()}`,
      title: formData.title,
      posterUrl: formData.posterUrl || 'https://picsum.photos/300/450',
      backdropUrl: formData.backdropUrl || 'https://picsum.photos/1200/600',
      overview: formData.overview,
      releaseDate: formData.releaseDate,
      genres: formData.genres.split(',').map(g => g.trim()).filter(g => g),
      runtime: parseInt(formData.runtime) || 0,
      language: formData.language,
      popularity: editingId ? (movies.find(m => m.id === editingId)?.popularity || 50) : 50,
      director: formData.director,
      writer: formData.writer,
      cast: formData.cast.split(',').map(c => c.trim()).filter(c => c),
      crew: formData.crew.split(',').map(c => c.trim()).filter(c => c),
      productionCompany: formData.productionCompany,
      country: formData.country,
      ageRating: formData.ageRating,
      trailerUrl: formData.trailerUrl,
      platforms: platforms.filter(p => p.name && p.url),
      averageAspects: editingId ? (movies.find(m => m.id === editingId)?.averageAspects || { story: 5, direction: 5, acting: 5, music: 5, cinematography: 5, emotionalImpact: 5, rewatchValue: 5 }) : { story: 5, direction: 5, acting: 5, music: 5, cinematography: 5, emotionalImpact: 5, rewatchValue: 5 },
      vibeCounts: editingId ? (movies.find(m => m.id === editingId)?.vibeCounts || { slappedHard: 0, worthTheSlap: 0, softSlap: 0, missedTheSlap: 0 }) : { slappedHard: 0, worthTheSlap: 0, softSlap: 0, missedTheSlap: 0 },
      overallScore: editingId ? (movies.find(m => m.id === editingId)?.overallScore || 5.0) : 5.0,
      voteCount: editingId ? (movies.find(m => m.id === editingId)?.voteCount || 0) : 0
    };

    if (editingId) {
      updateMovie(movieData);
      alert('Record updated successfully.');
      handleCancelEdit();
    } else {
      addMovie(movieData);
      alert('Record injected into database successfully.');
      handleCancelEdit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const TabButton = ({ id, label, icon }: { id: AdminTab, label: string, icon: React.ReactNode }) => (
    <button
      onClick={() => { setActiveTab(id); setSearchQuery(''); handleCancelEdit(); }}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold transition-all ${activeTab === id
        ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/40'
        : 'text-slate-500 hover:text-white hover:bg-slate-800'
        }`}
    >
      {icon} <span className="hidden sm:inline">{label}</span>
    </button>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-fade-in">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-500/10 rounded-xl"><ShieldCheck className="text-red-500" size={28} /></div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Admin System Control</h1>
            {/* <p className="text-slate-500 text-xs">MySQL v8.0 Connected • System Latency: 24ms</p> */}
          </div>
        </div>

        <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800 self-start md:self-center">
          <TabButton id="library" label="Manage Library" icon={<Database size={18} />} />
          <TabButton id="editors-choice" label="Editor's Choice" icon={<Star size={18} />} />
          <TabButton id="users" label="Users" icon={<Users size={18} />} />
          <TabButton id="premium-users" label="Premium Members" icon={<Crown size={18} />} />
          <TabButton id="analytics" label="Analytics" icon={<Briefcase size={18} />} />
        </div>
      </div>

      {/* Content Areas */}
      <div className="min-h-[600px]">
        {activeTab === 'library' && (
          <div className="space-y-6">
            {!editingId && !isAddingNew ? (
              <div className="animate-fade-in space-y-6">
                {/* --- Advanced Filter Panel --- */}
                <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl space-y-6 mb-6">
                  {/* Top Row: Search, Type, Language, Sort */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-4 lg:col-span-5 relative">
                      <label className="text-[10px] uppercase text-slate-500 font-bold mb-1 block">Keywords</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search title, director, cast..."
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:ring-1 focus:ring-violet-500 transition-all"
                        />
                      </div>
                    </div>
                    <div className="md:col-span-3 relative">
                      <label className="text-[10px] uppercase text-slate-500 font-bold mb-1 block">Language</label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500"
                      >
                        {allLanguages.map(l => <option key={l} value={l}>{l === 'All' ? 'All Languages' : l}</option>)}
                      </select>
                    </div>
                    <div className="md:col-span-3 lg:col-span-2 relative">
                      <label className="text-[10px] uppercase text-slate-500 font-bold mb-1 block">Sort By</label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500"
                      >
                        <option value="popularity">Most Popular</option>
                        <option value="score">Top Rated</option>
                        <option value="releaseDate">Newest</option>
                      </select>
                    </div>
                    <div className="md:col-span-2 flex items-end">
                      <button
                        onClick={() => setIsAddingNew(true)}
                        className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-lg font-bold text-sm transition-all shadow-lg shadow-violet-900/20"
                      >
                        <Plus size={16} /> Add New
                      </button>
                    </div>
                  </div>

                  {/* Middle Row: Genres Pills */}
                  <div>
                    <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block">Genres</label>
                    <div className="flex flex-wrap gap-2">
                      {allGenres.map(genre => {
                        const isSelected = selectedGenres.includes(genre);
                        return (
                          <button
                            key={genre}
                            onClick={() => handleGenreToggle(genre)}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${isSelected
                              ? 'bg-violet-600 border-violet-500 text-white shadow-lg shadow-violet-500/20'
                              : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                              }`}
                          >
                            {genre}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Row: Ranges & Score */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-slate-800/50">
                    {/* Release Year */}
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase text-slate-500 font-bold flex items-center gap-1"><Calendar size={12} /> Release Year</label>
                      <div className="flex gap-2 items-center">
                        <input type="number" placeholder="From" value={yearFrom} onChange={e => setYearFrom(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg py-1.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500" min="1900" max="2030" />
                        <span className="text-slate-600">-</span>
                        <input type="number" placeholder="To" value={yearTo} onChange={e => setYearTo(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg py-1.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500" min="1900" max="2030" />
                      </div>
                    </div>

                    {/* Min Score & Clear */}
                    <div className="flex items-end gap-4 md:col-span-2">
                      <div className="flex-grow space-y-2">
                        <label className="text-[10px] uppercase text-slate-500 font-bold flex items-center gap-1"><Star size={12} /> Min Score: {minScore}</label>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          step="0.5"
                          value={minScore}
                          onChange={(e) => setMinScore(Number(e.target.value))}
                          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-violet-500"
                        />
                      </div>
                      <button onClick={handleClearFilters} className="px-4 py-2 bg-slate-800 hover:bg-red-500/10 text-slate-300 hover:text-red-400 rounded-lg text-sm font-bold transition-colors mb-0.5 border border-slate-700 hover:border-red-500/30 whitespace-nowrap">
                        <Filter size={14} className="inline mr-1" /> Clear All
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-950/50">
                      <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">
                        <th className="py-4 px-6 border-b border-slate-800">Movie Entry</th>
                        <th className="py-4 px-6 border-b border-slate-800">Director</th>
                        <th className="py-4 px-6 border-b border-slate-800">Release</th>
                        <th className="py-4 px-6 border-b border-slate-800">Rating</th>
                        <th className="py-4 px-6 border-b border-slate-800 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {paginatedMovies.map(movie => (
                        <tr key={movie.id} className="hover:bg-slate-800/30 transition-colors group">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <img src={movie.posterUrl} alt="" className="w-10 h-14 object-cover rounded-md shadow-md bg-slate-800" />
                              <div>
                                <div className="font-bold text-slate-200 text-sm">{movie.title}</div>
                                <div className="text-[10px] text-slate-500 mt-0.5">{movie.genres.join(', ')}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-sm text-slate-400">{movie.director || 'Unknown'}</td>
                          <td className="py-4 px-6 text-sm text-slate-400 font-mono">{movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : 'N/A'}</td>
                          <td className="py-4 px-6">
                            <span className="bg-slate-950 px-2 py-1 rounded-md text-[10px] font-bold text-violet-400 border border-violet-900/30">
                              {movie.overallScore.toFixed(1)}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right space-x-2">
                            <button
                              onClick={() => toggleEditorsChoice(movie.id)}
                              className={`p-2 rounded-lg transition-all ${editorsChoiceIds.includes(movie.id) ? 'text-yellow-400 bg-yellow-400/10' : 'text-slate-600 hover:text-yellow-400 hover:bg-slate-800'}`}
                              title={editorsChoiceIds.includes(movie.id) ? "Remove from Editor's Choice" : "Add to Editor's Choice"}
                            >
                              <Star size={16} fill={editorsChoiceIds.includes(movie.id) ? "currentColor" : "none"} />
                            </button>
                            <button onClick={() => handleEditClick(movie)} className="text-slate-500 hover:text-amber-400 p-2 rounded-lg hover:bg-slate-800 transition-all"><Pencil size={16} /></button>
                            <button onClick={() => { if (confirm(`Delete "${movie.title}"?`)) deleteMovie(movie.id) }} className="text-slate-500 hover:text-red-500 p-2 rounded-lg hover:bg-slate-800 transition-all"><Trash2 size={16} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredMovies.length === 0 && (
                    <div className="py-20 text-center text-slate-600 italic text-sm">No records found matching query.</div>
                  )}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-4 py-4">
                    <button
                      onClick={() => { setCurrentPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-violet-500 disabled:opacity-50 disabled:hover:text-slate-400 disabled:hover:border-slate-800 transition-all"
                    >
                      <ChevronLeft size={20} />
                    </button>

                    <span className="text-slate-400 text-sm font-medium">
                      Page <span className="text-white">{currentPage}</span> of <span className="text-white">{totalPages}</span>
                    </span>

                    <button
                      onClick={() => { setCurrentPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-violet-500 disabled:opacity-50 disabled:hover:text-slate-400 disabled:hover:border-slate-800 transition-all"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="animate-slide-up max-w-4xl mx-auto">
                <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-2xl">
                  <div className="flex justify-between items-center mb-8 pb-4 border-b border-slate-800">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      {editingId ? <Pencil className="text-amber-400" /> : <Plus className="text-violet-400" />}
                      {editingId ? `Editing Record: ${formData.title}` : 'Inject New Cinematic Record'}
                    </h2>
                    <button onClick={handleCancelEdit} className="text-slate-400 hover:text-white bg-slate-800 px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2">
                      <X size={14} /> Cancel Operation
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-10">
                    {/* Section 1: Core Content */}
                    <div className="space-y-6">
                      <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest flex items-center gap-2">
                        <Info size={14} /> Basic Information
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Master Title</label>
                          <input name="title" value={formData.title} onChange={handleChange} required className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Genres (Comma Separated)</label>
                          <input name="genres" value={formData.genres} onChange={handleChange} placeholder="Sci-Fi, Action, Thriller" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Overview Summary</label>
                          <textarea name="overview" value={formData.overview} onChange={handleChange} required rows={3} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none resize-none" />
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Production Personnel */}
                    <div className="space-y-6">
                      <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest flex items-center gap-2">
                        <Clapperboard size={14} /> Cast & Crew
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Director</label>
                          <input name="director" value={formData.director} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Writer</label>
                          <input name="writer" value={formData.writer} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Principal Cast (Comma Separated)</label>
                          <input name="cast" value={formData.cast} onChange={handleChange} placeholder="Actor 1, Actor 2, ..." className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Main Crew (Comma Separated)</label>
                          <input name="crew" value={formData.crew} onChange={handleChange} placeholder="Editor Name, DP Name, ..." className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Metadata & Distribution */}
                    <div className="space-y-6">
                      <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest flex items-center gap-2">
                        <Settings size={14} /> Metadata & Distribution
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Release Date</label>
                          <input type="date" name="releaseDate" value={formData.releaseDate} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Language</label>
                          <input name="language" value={formData.language} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Age Rating</label>
                          <select name="ageRating" value={formData.ageRating} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none">
                            <option value="">Select Rating</option>
                            <option value="G">G - General</option>
                            <option value="PG">PG - Parental Guidance</option>
                            <option value="PG-13">PG-13</option>
                            <option value="R">R - Restricted</option>
                            <option value="NC-17">NC-17</option>
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Production House</label>
                          <input name="productionCompany" value={formData.productionCompany} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Runtime (min)</label>
                          <input type="number" name="runtime" value={formData.runtime} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* Section 4: Assets */}
                    <div className="space-y-6">
                      <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest flex items-center gap-2">
                        <Globe size={14} /> Media Assets
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Poster URL</label>
                          <input name="posterUrl" value={formData.posterUrl} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Backdrop URL</label>
                          <input name="backdropUrl" value={formData.backdropUrl} onChange={handleChange} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Trailer Link (YouTube)</label>
                          <input name="trailerUrl" value={formData.trailerUrl} onChange={handleChange} placeholder="https://www.youtube.com/watch?v=..." className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none" />
                        </div>
                      </div>
                    </div>

                    {/* Section 5: Watch Options */}
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest flex items-center gap-2">
                          <Film size={14} /> Watch Platforms
                        </h3>
                        <button
                          type="button"
                          onClick={() => setPlatforms([...platforms, { name: '', url: '', logoUrl: '' }])}
                          className="text-xs font-bold text-violet-400 hover:text-white flex items-center gap-1 transition-colors"
                        >
                          <Plus size={14} /> Add Platform
                        </button>
                      </div>

                      <div className="space-y-4">
                        {platforms.map((platform, index) => (
                          <div key={index} className="flex gap-4 items-start bg-slate-950 p-4 rounded-xl border border-slate-800">
                            <div className="flex-grow grid grid-cols-3 gap-4">
                              <div>
                                <label className="block text-[8px] font-bold text-slate-500 mb-1 uppercase">Platform Name</label>
                                <input
                                  value={platform.name}
                                  onChange={(e) => {
                                    const newPlatforms = [...platforms];
                                    newPlatforms[index].name = e.target.value;
                                    setPlatforms(newPlatforms);
                                  }}
                                  placeholder="e.g. Netflix"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:border-violet-500 outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] font-bold text-slate-500 mb-1 uppercase">Watch URL</label>
                                <input
                                  value={platform.url}
                                  onChange={(e) => {
                                    const newPlatforms = [...platforms];
                                    newPlatforms[index].url = e.target.value;
                                    setPlatforms(newPlatforms);
                                  }}
                                  placeholder="https://..."
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:border-violet-500 outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[8px] font-bold text-slate-500 mb-1 uppercase">Logo URL</label>
                                <input
                                  value={platform.logoUrl}
                                  onChange={(e) => {
                                    const newPlatforms = [...platforms];
                                    newPlatforms[index].logoUrl = e.target.value;
                                    setPlatforms(newPlatforms);
                                  }}
                                  placeholder="https://.../logo.png"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:border-violet-500 outline-none"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const newPlatforms = platforms.filter((_, i) => i !== index);
                                setPlatforms(newPlatforms);
                              }}
                              className="text-slate-600 hover:text-red-500 mt-6"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end pt-6 border-t border-slate-800">
                      <button type="submit" className="bg-violet-600 hover:bg-violet-500 text-white px-10 py-3 rounded-xl font-bold shadow-xl shadow-violet-900/20 transition-all active:scale-95">
                        {editingId ? 'Update Record' : 'Create Entry'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="animate-fade-in space-y-6">
            <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
              <h2 className="font-bold text-white flex items-center gap-2 px-2"><Users className="text-violet-400" size={18} /> User Registry Control</h2>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
                <input
                  type="text"
                  placeholder="Search identities..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-1.5 text-xs text-white focus:border-violet-500 outline-none"
                />
              </div>
            </div>

            <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-950/50">
                  <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">
                    <th className="py-4 px-6 border-b border-slate-800">Account Identity</th>
                    <th className="py-4 px-6 border-b border-slate-800">Username</th>
                    <th className="py-4 px-6 border-b border-slate-800">Privileges</th>
                    <th className="py-4 px-6 border-b border-slate-800">Engagement</th>
                    <th className="py-4 px-6 border-b border-slate-800 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-400">
                            {u.firstName ? u.firstName.charAt(0) : u.username.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-200 text-sm">{u.firstName} {u.lastName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-slate-400">@{u.username}</td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${u.role === UserRole.ADMIN ? 'bg-red-500/10 text-red-500 border border-red-500/30' :
                          u.role === UserRole.PREMIUM ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30' :
                            'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-400">{u.watchlist.length} Watched</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end items-center gap-2">
                          {u.role === UserRole.PREMIUM && (
                            <button
                              onClick={() => {
                                if (confirm(`Remove premium membership for ${u.username}?`)) {
                                  api.updateUserRole(u.id, 'user')
                                    .then(() => {
                                      setAllUsers(prev => prev.map(user => user.id === u.id ? { ...user, role: UserRole.USER, premiumSince: undefined } : user));
                                      alert("Membership removed.");
                                    })
                                    .catch(err => alert("Failed: " + err.message));
                                }
                              }}
                              title="Remove Membership"
                              className="text-amber-500 hover:text-white p-2 rounded-lg hover:bg-amber-500/20 transition-all"
                            >
                              <UserMinus size={16} />
                            </button>
                          )}

                          {u.role !== UserRole.ADMIN && (
                            <button
                              onClick={() => {
                                if (confirm(`Permanently delete user ${u.username}? This cannot be undone.`)) {
                                  api.deleteUser(u.id)
                                    .then(() => {
                                      setAllUsers(prev => prev.filter(user => user.id !== u.id));
                                    })
                                    .catch(err => alert("Failed to delete: " + err.message));
                                }
                              }}
                              title="Delete User"
                              className="text-slate-500 hover:text-red-500 p-2 rounded-lg hover:bg-slate-800 transition-all"
                            >
                              <UserX size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'premium-users' && (
          <div className="animate-fade-in space-y-6">
            <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
              <h2 className="font-bold text-white flex items-center gap-2 px-2"><Crown className="text-amber-400" size={18} /> Premium Subscribers</h2>
              <div className="text-slate-400 text-xs">
                Showing all {allUsers.filter(u => u.role === UserRole.PREMIUM).length} premium members
              </div>
            </div>

            <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-950/50">
                  <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">
                    <th className="py-4 px-6 border-b border-slate-800">Member</th>
                    <th className="py-4 px-6 border-b border-slate-800">Email</th>
                    <th className="py-4 px-6 border-b border-slate-800">Member Since</th>
                    <th className="py-4 px-6 border-b border-slate-800">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {allUsers.filter(u => u.role === UserRole.PREMIUM).map(u => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 font-bold text-xs">
                            {u.username.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-slate-200 text-sm">{u.firstName} {u.lastName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-slate-400">{u.email}</td>
                      <td className="py-4 px-6 text-sm text-slate-400 font-mono">
                        {u.premiumSince ? new Date(u.premiumSince).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-4 px-6">
                        <span className="bg-amber-500/10 text-amber-500 border border-amber-500/30 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">Active</span>
                      </td>
                    </tr>
                  ))}
                  {allUsers.filter(u => u.role === UserRole.PREMIUM).length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-slate-500 italic text-sm">No premium subscribers found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'editors-choice' && (
          <div className="space-y-8 animate-fade-in">
            {/* Header / Intro */}
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
              <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
                <Star className="text-yellow-400" fill="currentColor" /> Editor's Curation
              </h2>
              <p className="text-slate-400 text-sm">
                Hand-pick movies to feature on the Discover page.
                Add <strong>Editorial Summaries</strong> and set <strong>Rank Order</strong> (lower # appears first).
              </p>
            </div>

            {/* Add New Section */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Add to Collection</h3>
              <div className="flex gap-4">
                <div className="relative flex-grow max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input
                    type="text"
                    placeholder="Search library to add..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:ring-1 focus:ring-violet-500"
                    onChange={(e) => {
                      /* In a real app we'd likely have a dropdown with search results here. 
                       For this MVP, users should use the Library tab to Star/Add movies 
                       and use THIS tab to currate/edit them. 
                      */
                    }}
                  />
                </div>
                <div className="text-xs text-slate-500 flex items-center">
                  * Pro Tip: Use the "Manage Library" tab to quickly add movies by clicking the Star icon.
                </div>
              </div>
            </div>

            {/* Management List */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-950/50">
                  <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">
                    <th className="py-4 px-6 border-b border-slate-800 w-20 text-center">Rank</th>
                    <th className="py-4 px-6 border-b border-slate-800">Movie</th>
                    <th className="py-4 px-6 border-b border-slate-800">Editorial Notes</th>
                    <th className="py-4 px-6 border-b border-slate-800 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {editorMovies.sort((a, b) => (a.rankOrder || 0) - (b.rankOrder || 0)).map(movie => (
                    <tr key={movie.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6 text-center">
                        <input
                          type="number"
                          defaultValue={movie.rankOrder || 0}
                          className="w-12 bg-slate-950 border border-slate-700 rounded text-center text-white py-1 text-sm font-bold"
                          onBlur={(e) => {
                            const newVal = parseInt(e.target.value);
                            if (newVal !== movie.rankOrder) {
                              const updated = { ...movie, rankOrder: newVal };
                              setEditorMovies(prev => prev.map(m => m.id === movie.id ? updated : m));
                              api.updateEditorChoice(movie.id, { editorialSummary: movie.editorialSummary, rankOrder: newVal });
                            }
                          }}
                        />
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img src={movie.posterUrl} className="w-10 h-14 object-cover rounded shadow-md" alt="" />
                          <div>
                            <div className="font-bold text-slate-200 text-sm">{movie.title}</div>
                            <div className="text-[10px] text-slate-500">{new Date(movie.releaseDate).getFullYear()} • {movie.director}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <textarea
                          defaultValue={movie.editorialSummary || ''}
                          placeholder="Why is this a top pick?"
                          rows={2}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-300 focus:border-violet-500 outline-none resize-none"
                          onBlur={(e) => {
                            const newVal = e.target.value;
                            if (newVal !== movie.editorialSummary) {
                              const updated = { ...movie, editorialSummary: newVal };
                              setEditorMovies(prev => prev.map(m => m.id === movie.id ? updated : m));
                              api.updateEditorChoice(movie.id, { editorialSummary: newVal, rankOrder: movie.rankOrder });
                            }
                          }}
                        />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={async () => {
                            if (confirm("Remove from Editor's Choice?")) {
                              await api.removeFromEditorsChoice(movie.id);
                              setEditorMovies(prev => prev.filter(m => m.id !== movie.id));
                            }
                          }}
                          className="text-slate-500 hover:text-red-500 p-2 rounded-lg hover:bg-slate-800 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {editorMovies.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-slate-600 italic text-sm">
                        No Editor's Choice movies selected yet. Go to Library to add some!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && <AnalyticsDashboard />}
      </div>
    </div>
  );
};

// --- Analytics Sub-Component ---
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area, Legend } from 'recharts';

type Timeframe = 'day' | 'week' | 'month' | 'year';

const AnalyticsDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [trendTimeframe, setTrendTimeframe] = useState<Timeframe>('week');
  const [growthTimeframe, setGrowthTimeframe] = useState<Timeframe>('year');

  useEffect(() => {
    api.getAnalytics().then(res => {
      setData(res);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-10 text-center text-slate-500 animate-pulse">Running Data Analysis Protocols...</div>;
  if (!data) return <div className="p-10 text-center text-red-400">Failed to load analytics data.</div>;

  const getTrendLabel = () => {
    switch (trendTimeframe) {
      case 'day': return 'Last 24 Hours';
      case 'week': return 'Last 7 Days';
      case 'month': return 'Last 30 Days';
      case 'year': return 'Last 365 Days';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Total ARR"
          value={`₹${data.stats.revenue?.toLocaleString()}`}
          change={`${data.stats.growthPercent?.revenue?.toFixed(1)}%`}
          isNegative={data.stats.growthPercent?.revenue < 0}
          icon={<Briefcase size={20} className="text-emerald-400" />}
        />
        <KPICard
          title="Total Users"
          value={data.stats.totalUsers}
          change={`${data.stats.growthPercent?.totalUsers?.toFixed(1)}%`}
          isNegative={data.stats.growthPercent?.totalUsers < 0}
          icon={<Users size={20} className="text-violet-400" />}
        />
        <KPICard
          title="Premium Subs"
          value={data.stats.premiumUsers}
          change={`${data.stats.growthPercent?.premiumUsers?.toFixed(1)}%`}
          isNegative={data.stats.growthPercent?.premiumUsers < 0}
          icon={<Crown size={20} className="text-amber-400" />}
        />
        <KPICard
          title="Active Users"
          value={data.stats.activeUsers}
          change={`${data.stats.growthPercent?.activeUsers?.toFixed(1)}%`}
          isNegative={data.stats.growthPercent?.activeUsers < 0}
          icon={<Globe size={20} className="text-blue-400" />}
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Chart */}
        <div className="lg:col-span-2 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <h3 className="text-white font-bold flex items-center gap-2">
              <div className="p-1 bg-violet-500/20 rounded"><UserPlus size={16} className="text-violet-400" /></div>
              User Growth Trajectory
            </h3>
            {/* Timeframe Tabs */}
            <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex text-xs font-bold">
              {(['day', 'week', 'month', 'year'] as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setGrowthTimeframe(tf)}
                  className={`px-3 py-1.5 rounded-md capitalize transition-all ${growthTimeframe === tf
                    ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/20'
                    : 'text-slate-500 hover:text-white hover:bg-slate-800'
                    }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.growth[growthTimeframe]}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Genre Popularity (By Page Visits) */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <h3 className="text-white font-bold mb-6 flex items-center gap-2">
            <div className="p-1 bg-fuchsia-500/20 rounded"><Film size={16} className="text-fuchsia-400" /></div>
            Genre Popularity (Page Visits)
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.genres} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" stroke="#64748b" fontSize={10} hide />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={80} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: '#1e293b' }}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="value" fill="#d946ef" radius={[0, 4, 4, 0]} barSize={20} name="Visits" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Trending Movies (New Section with Timeframes) */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h3 className="text-white font-bold flex items-center gap-2">
            <div className="p-1 bg-amber-500/20 rounded"><TrendingUp size={16} className="text-amber-400" /></div>
            Most Trending Movies
          </h3>

          {/* Timeframe Tabs */}
          <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex text-xs font-bold">
            {(['day', 'week', 'month', 'year'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTrendTimeframe(tf)}
                className={`px-3 py-1.5 rounded-md capitalize transition-all ${trendTimeframe === tf
                  ? 'bg-amber-500 text-white shadow-lg shadow-amber-900/20'
                  : 'text-slate-500 hover:text-white hover:bg-slate-800'
                  }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.trending[trendTimeframe]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="title" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} interval={0} angle={-15} textAnchor="end" height={60} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: '#1e293b' }}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                itemStyle={{ color: '#fff' }}
              />
              <Bar dataKey="views" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={40} name="Views" />
            </BarChart>
          </ResponsiveContainer>
          {(!data.trending[trendTimeframe] || data.trending[trendTimeframe].length === 0) && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-600 text-sm italic pt-10">
              No data for this period yet.
            </div>
          )}
        </div>
      </div>

      {/* Engagement Metrics */}
      <div className="grid grid-cols-1 gap-6">
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2">
            <div className="p-1 bg-emerald-500/20 rounded"><Users size={16} className="text-emerald-400" /></div>
            Engagement Deep Dive
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col items-center text-center group hover:border-amber-500/50 transition-colors">
              <div className="bg-slate-900 p-2 rounded-full mb-2 group-hover:scale-110 transition-transform">
                <Film size={18} className="text-amber-400" />
              </div>
              <div className="text-slate-500 text-[10px] uppercase font-bold mb-1">Avg Movies Visited / User</div>
              <div className="text-xl font-bold text-white">{data.engagement?.avgMoviesVisited || '0'}</div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col items-center text-center group hover:border-pink-500/50 transition-colors">
              <div className="bg-slate-900 p-2 rounded-full mb-2 group-hover:scale-110 transition-transform">
                <MessageSquare size={18} className="text-pink-400" />
              </div>
              <div className="text-slate-500 text-[10px] uppercase font-bold mb-1">Avg Social Posts / User</div>
              <div className="text-xl font-bold text-white">{data.engagement?.avgSocialPosts || '0'}</div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

const KPICard = ({ title, value, change, icon, isNegative }: any) => (
  <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
    <div className="flex justify-between items-start mb-4">
      <div>
        <p className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">{title}</p>
        <h4 className="text-2xl font-bold text-white mt-1">{value}</h4>
      </div>
      <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 group-hover:border-slate-700 transition-colors">
        {icon}
      </div>
    </div>
    <div className={`text-xs font-bold flex items-center gap-1 ${isNegative ? 'text-red-400' : 'text-emerald-400'}`}>
      <span>{isNegative ? '↓' : '↑'} {change}</span>
      <span className="text-slate-600 font-normal">vs last month</span>
    </div>
    <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-violet-500/10 to-transparent rounded-full blur-2xl group-hover:from-violet-500/20 transition-all"></div>
  </div>
);

export default Admin;
