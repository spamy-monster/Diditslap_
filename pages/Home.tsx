import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { api } from '../services/apiService';
import { Star, TrendingUp, SlidersHorizontal, ArrowUpDown, Flame, Award, Clock, Search } from 'lucide-react';
import AspectRadarChart from '../components/AspectRadarChart';
import { Movie } from '../types';

type SortOption = 'score' | 'popularity' | 'releaseDate';

const MovieCard: React.FC<{ movie: Movie }> = ({ movie }) => (
  <Link to={`/movie/${movie.id}`} className="block min-w-[160px] md:min-w-[200px] group bg-slate-900 rounded-lg border border-slate-800 hover:border-violet-500 transition-all overflow-hidden flex flex-col h-full shadow-lg snap-start relative">
    <div className="relative aspect-[2/3] overflow-hidden">
      <img
        src={movie.posterUrl}
        alt={movie.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm text-white text-sm font-bold w-10 h-10 rounded-full flex items-center justify-center border border-violet-500/50 shadow-lg">
        {movie.voteCount > 0 && movie.overallScore > 0 ? movie.overallScore.toFixed(1) : '- -'}
      </div>
      {movie.editorialSummary && (
        <div className="absolute bottom-0 left-0 right-0 bg-violet-900/90 backdrop-blur-md p-2 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
          <p className="text-[10px] text-white italic line-clamp-2">" {movie.editorialSummary} "</p>
        </div>
      )}
    </div>
    <div className="p-3 flex flex-col flex-grow">
      <h3 className="font-semibold text-slate-100 text-sm mb-1 truncate group-hover:text-violet-400 transition-colors">{movie.title}</h3>
      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-auto">
        <span>{new Date(movie.releaseDate).getFullYear()}</span>
        <span>{movie.runtime} min</span>
      </div>
    </div>
  </Link>
);

const MovieSection: React.FC<{ title: string; icon: React.ReactNode; movies: Movie[] }> = ({ title, icon, movies }) => {
  if (movies.length === 0) return null;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 px-1">
        {icon}
        <h2 className="text-xl font-bold text-white">{title}</h2>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4 px-1 snap-x scrollbar-hide">
        {movies.map(movie => <MovieCard key={movie.id} movie={movie} />)}
      </div>
    </div>
  );
};

const Home: React.FC = () => {
  const { movies, user } = useStore();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';

  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [editorsChoice, setEditorsChoice] = useState<Movie[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [trending, editors] = await Promise.all([
          api.getTrendingMovies(),
          api.getEditorsChoice()
        ]);
        setTrendingMovies(trending);
        setEditorsChoice(editors);
      } catch (err) {
        console.error("Failed to fetch home data", err);
        // Fallback for trending
        setTrendingMovies([...movies].sort((a, b) => b.popularity - a.popularity).slice(0, 8));
      }
    };
    fetchData();
  }, [movies]);

  // Logic for Sections
  // const trendingMovies = useMemo(() => [...movies].sort((a, b) => b.popularity - a.popularity).slice(0, 8), [movies]);
  const topRatedMovies = useMemo(() => [...movies].sort((a, b) => b.overallScore - a.overallScore).slice(0, 8), [movies]);
  const newReleases = useMemo(() => {
    const now = new Date();
    return [...movies]
      .filter(m => new Date(m.releaseDate) > now) // Future only
      .sort((a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime()) // Nearest first
      .slice(0, 8);
  }, [movies]);

  return (
    <div className="space-y-12 pb-12">

      {/* Search Result Header (Only if searching) */}
      {searchQuery && (
        <div className="flex items-center gap-2 mb-4">
          <Search className="text-violet-400" />
          <h2 className="text-2xl font-bold">Results for "{searchQuery}"</h2>
        </div>
      )}

      {/* Discovery Sections (Hide if searching) */}
      {!searchQuery && (
        <>
          <MovieSection title="Trending Now" icon={<Flame className="text-orange-500" />} movies={trendingMovies} />
          <MovieSection title="Editor's Choice" icon={<Star className="text-violet-400" fill="currentColor" />} movies={editorsChoice} />
          <MovieSection title="Critically Acclaimed" icon={<Award className="text-yellow-400" />} movies={topRatedMovies} />
          <MovieSection title="Upcoming Movies" icon={<Clock className="text-blue-400" />} movies={newReleases} />
        </>
      )}

      {/* If searching, redirect or show minimal results here? 
          Actually, search is global in Navbar now usually, or redirected. 
          If param exists, we can perhaps show a "Go to Deep Dive for results" or just minimal list.
          For now, let's keep search result section simple or remove if user wants strict separation.
          User asked to SHIFT deep dive, so Home should likely just be the curated sections.
      */}

      {searchQuery && (
        <div className="text-center py-12">
          <p className="text-slate-400 mb-4">Looking for something specific?</p>
          <Link to={`/deep-dive?search=${encodeURIComponent(searchQuery)}`} className="bg-violet-600 px-6 py-2 rounded-lg text-white font-bold hover:bg-violet-500 transition-all">
            Search in Deep Dive
          </Link>
        </div>
      )}
    </div>
  );
};

export default Home;