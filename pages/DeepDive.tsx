import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { TrendingUp, SlidersHorizontal, ArrowUpDown, Search, ChevronLeft, ChevronRight, X, Calendar, Clock, Star, Filter } from 'lucide-react';

type SortOption = 'score' | 'popularity' | 'releaseDate';
const ITEMS_PER_PAGE = 25;

const DeepDive: React.FC = () => {
    const { movies } = useStore();
    const [searchParams] = useSearchParams();
    const initialQuery = searchParams.get('search') || '';

    // -- Filter State --
    const [searchQuery, setSearchQuery] = useState(initialQuery);
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [minScore, setMinScore] = useState<number>(0);
    const [sortBy, setSortBy] = useState<SortOption>('popularity');

    // New Advanced Filters
    const [yearFrom, setYearFrom] = useState('');
    const [yearTo, setYearTo] = useState('');
    const [runtimeMin, setRuntimeMin] = useState('');
    const [runtimeMax, setRuntimeMax] = useState('');
    const [language, setLanguage] = useState('All');

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);

    // -- Effects --
    useEffect(() => {
        setSearchQuery(initialQuery);
        setCurrentPage(1);
    }, [initialQuery]);

    useEffect(() => {
        setCurrentPage(1);
    }, [selectedGenres, minScore, sortBy, searchQuery, yearFrom, yearTo, runtimeMin, runtimeMax, language]);

    // -- Logic --
    const handleGenreToggle = (genre: string) => {
        setSelectedGenres(prev =>
            prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
        );
    };

    const handleClearAll = () => {
        setSearchQuery('');
        setSelectedGenres([]);
        setMinScore(0);
        setSortBy('popularity');
        setYearFrom('');
        setYearTo('');
        setRuntimeMin('');
        setRuntimeMax('');
        setLanguage('All');
        setCurrentPage(1);
    };

    const allGenres = useMemo(() => Array.from(new Set(movies.flatMap(m => m.genres))).sort(), [movies]);

    // ISO 639-1 Code Mapping
    const LANGUAGE_MAP: Record<string, string> = {
        'English': 'en',
        'Hindi': 'hi',
        'Tamil': 'ta',
        'Telugu': 'te',
        'Kannada': 'kn',
        'Malayalam': 'ml'
    };

    // Display Keys
    const allLanguages = ['All', ...Object.keys(LANGUAGE_MAP)];

    // -- Filtering Logic --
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

        // 5. Runtime Range
        if (runtimeMin) result = result.filter(m => m.runtime >= parseInt(runtimeMin));
        if (runtimeMax) result = result.filter(m => m.runtime <= parseInt(runtimeMax));

        // 6. Language
        if (language !== 'All') {
            const targetCode = LANGUAGE_MAP[language];
            if (targetCode) {
                result = result.filter(m => (m.language || '').toLowerCase() === targetCode);
            }
        }

        // -- Sorting --
        result = [...result].sort((a, b) => {
            if (sortBy === 'score') return b.overallScore - a.overallScore;
            if (sortBy === 'releaseDate') return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
            // Popularity now sorts by Vote Count
            return b.voteCount - a.voteCount;
        });
        return result;
    }, [movies, selectedGenres, minScore, sortBy, searchQuery, yearFrom, yearTo, runtimeMin, runtimeMax, language]);

    // Pagination Logic
    const totalPages = Math.ceil(filteredMovies.length / ITEMS_PER_PAGE);
    const paginatedMovies = filteredMovies.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <TrendingUp className="text-violet-400" />
                        <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400">Deep Dive Explorer</h2>
                    </div>
                </div>

                {/* --- Advanced Filter Panel --- */}
                <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl space-y-6">
                    {/* Top Row: Search, Type, Language, Sort */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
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
                        <div className="md:col-span-2 relative">
                            <label className="text-[10px] uppercase text-slate-500 font-bold mb-1 block">Type</label>
                            <select className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500 appearance-none">
                                <option>Movies</option>
                                <option disabled>TV Shows (Soon)</option>
                            </select>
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
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500"
                            >
                                <option value="popularity">Most Popular</option>
                                <option value="score">Top Rated</option>
                                <option value="releaseDate">Newest</option>
                            </select>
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

                        {/* Runtime */}
                        <div className="space-y-2">
                            <label className="text-[10px] uppercase text-slate-500 font-bold flex items-center gap-1"><Clock size={12} /> Runtime (Minutes)</label>
                            <div className="flex gap-2 items-center">
                                <input type="number" placeholder="Min" value={runtimeMin} onChange={e => setRuntimeMin(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg py-1.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500" />
                                <span className="text-slate-600">-</span>
                                <input type="number" placeholder="Max" value={runtimeMax} onChange={e => setRuntimeMax(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg py-1.5 px-3 text-sm text-white focus:ring-1 focus:ring-violet-500" />
                            </div>
                        </div>

                        {/* Min Score & Clear */}
                        <div className="flex items-end gap-4">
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
                            <button onClick={handleClearAll} className="px-4 py-2 bg-slate-800 hover:bg-red-500/10 text-slate-300 hover:text-red-400 rounded-lg text-sm font-bold transition-colors mb-0.5 border border-slate-700 hover:border-red-500/30 whitespace-nowrap">
                                Clear All
                            </button>
                        </div>
                    </div>
                </div>

                {/* Grid Results */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
                    {paginatedMovies.map(movie => (
                        <Link to={`/movie/${movie.id}`} key={movie.id} className="group bg-slate-900 rounded-lg border border-slate-800 hover:border-violet-500 transition-all overflow-hidden flex flex-col h-full shadow-lg hover:shadow-violet-500/10 hover:-translate-y-1 duration-300">
                            <div className="relative aspect-[2/3] overflow-hidden">
                                <img
                                    src={movie.posterUrl}
                                    alt={movie.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm text-white text-sm font-bold w-10 h-10 rounded-full flex items-center justify-center border border-violet-500/50 shadow-lg">
                                    {movie.voteCount > 0 && movie.overallScore > 0 ? movie.overallScore.toFixed(1) : '- -'}
                                </div>
                            </div>
                            <div className="p-4 flex flex-col flex-grow">
                                <h3 className="font-semibold text-slate-100 mb-1 truncate group-hover:text-violet-400 transition-colors">{movie.title}</h3>
                                <div className="flex items-center justify-between text-xs text-slate-400 mt-auto">
                                    <span>{new Date(movie.releaseDate).getFullYear()}</span>
                                    <div className="flex items-center gap-1">
                                        <Star size={10} className="text-yellow-500" />
                                        <span>{movie.voteCount}</span>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                    {filteredMovies.length === 0 && (
                        <div className="col-span-full py-20 text-center text-slate-500 border border-slate-800 border-dashed rounded-xl">
                            <Filter size={48} className="mx-auto mb-4 opacity-50" />
                            <h3 className="text-xl font-bold text-slate-300">No movies found</h3>
                            <p className="text-sm mt-2">Try adjusting your filters or search query.</p>
                            <button onClick={handleClearAll} className="mt-4 text-violet-400 hover:text-violet-300 font-bold text-sm">Clear All Filters</button>
                        </div>
                    )}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-4 py-8">
                        <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-violet-500 disabled:opacity-50 disabled:hover:text-slate-400 disabled:hover:border-slate-800 transition-all"
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <span className="text-slate-400 text-sm font-medium">
                            Page <span className="text-white">{currentPage}</span> of <span className="text-white">{totalPages}</span>
                        </span>

                        <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-violet-500 disabled:opacity-50 disabled:hover:text-slate-400 disabled:hover:border-slate-800 transition-all"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DeepDive;
