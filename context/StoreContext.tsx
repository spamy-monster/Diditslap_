import React, { createContext, useContext, useState, useEffect } from 'react';
import { Movie, User, UserRole, Review, AspectRating, DiscussionThread, GroupWatchSession, PersonalScheduleItem, VibeType } from '../types';
import { INITIAL_MOVIES } from '../constants';
import { api } from '../services/apiService';

interface StoreContextType {
  movies: Movie[];
  user: User | null;
  reviews: Review[];
  discussions: DiscussionThread[];
  groupSessions: GroupWatchSession[];
  isLoading: boolean;
  login: (username: string, password?: string) => Promise<void>;
  logout: () => void;
  register: (firstName: string, lastName: string, username: string, email: string, password?: string) => Promise<void>;
  resetPassword: (email: string, newPassword: string) => Promise<void>;
  checkUserExists: (email: string) => Promise<boolean>;
  upgradeToPremium: () => void;
  addReview: (movieId: string, content: string, aspects: AspectRating, vibe: VibeType) => void;
  deleteReview: (reviewId: string) => void;
  addMovie: (movie: Movie) => void;
  updateMovie: (movie: Movie) => void;
  deleteMovie: (movieId: string) => void;
  addToWatchlist: (movieId: string) => void;
  removeFromWatchlist: (movieId: string) => void;
  scheduleMovie: (movieId: string, date: string, notes: string) => void;
  unscheduleMovie: (scheduleId: string) => void;
  addDiscussion: (movieId: string, title: string) => void;
  deleteDiscussion: (threadId: string) => void;
  addComment: (threadId: string, content: string) => void;
  deleteComment: (threadId: string, commentId: string) => void;
  addGroupSession: (session: GroupWatchSession) => void;
  cancelGroupSession: (sessionId: string) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionThread[]>([]);
  const [groupSessions, setGroupSessions] = useState<GroupWatchSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initial Data Fetch
  useEffect(() => {
    const initData = async () => {
      setIsLoading(true);
      try {
        const fetchedMovies = await api.getMovies();
        const fetchedReviews = await api.getReviews();
        const fetchedDiscussions = await api.getDiscussions();
        const sessionUser = api.getSession();

        if (sessionUser) {
          // Fetch fresh user data from DB to ensure schedule/watchlist are up to date
          try {
            const freshUser = await api.getUser(sessionUser.id);
            setUser(freshUser);
            // Update local storage with fresh data
            localStorage.setItem('diditslap_session', JSON.stringify(freshUser));
          } catch (e) {
            console.error("Failed to refresh user data", e);
            setUser(sessionUser); // Fallback to session
          }
        } else {
          setUser(null);
        }

        if (fetchedMovies && fetchedMovies.length > 0) {
          setMovies(fetchedMovies);
        } else {
          // Fallback if DB is empty or connection fails temporarily
          console.warn("No movies found in DB using API.");
        }

        setReviews(fetchedReviews || []);
        setDiscussions(fetchedDiscussions || []);
      } catch (err) {
        console.warn("API/Database connection failed:", err);
        // Fallback or show error
      } finally {
        setIsLoading(false);
      }
    };
    initData();
  }, []);

  const login = async (usernameOrEmail: string, password?: string) => {
    const authenticatedUser = await api.login(usernameOrEmail, password);
    setUser(authenticatedUser);
  };

  const logout = () => {
    api.logout();
    setUser(null);
  };

  const register = async (firstName: string, lastName: string, username: string, email: string, password?: string) => {
    const newUser = await api.register({ firstName, lastName, username, email, password });
    setUser(newUser);
  };

  const resetPassword = async (email: string, newPassword: string) => {
    // API not implemented for this demo
    console.log("Reset password", email);
  };

  const checkUserExists = async (email: string) => {
    // Basic check, could be improved with API
    return false;
  };

  const upgradeToPremium = async () => {
    if (!user) return;

    // Mock Payment Flow
    if (window.confirm("Premium Upgrade Simulation\n\nPress OK to simulate a SUCCESSFUL payment.\nPress Cancel to simulate a FAILED payment.")) {
      try {
        const response = await api.mockUpgrade(user.id);
        if (response.success) {
          setUser(response.user);
          localStorage.setItem('diditslap_session', JSON.stringify(response.user));
        } else {
          alert("Upgrade failed on server.");
        }
      } catch (error: any) {
        console.error("Mock Upgrade Error:", error);
        alert("Error: " + error.message);
      }
    } else {
      alert("Payment Failed or Cancelled.");
    }
  };

  const addReview = (movieId: string, content: string, aspects: AspectRating, vibe: VibeType) => {
    if (!user) return;

    // Check if user already reviewed this movie
    const existingReviewIndex = reviews.findIndex(r => r.movieId === movieId && r.userId === user.id);
    const existingReview = reviews[existingReviewIndex];

    const newReview: Review = {
      id: existingReview ? existingReview.id : `r${Date.now()}`, // Reuse ID if exists
      movieId,
      userId: user.id,
      userName: user.username,
      userRole: user.role,
      content,
      aspects,
      vibe,
      timestamp: new Date().toISOString(),
      likes: existingReview ? existingReview.likes : 0
    };

    // Optimistic Update
    if (existingReview) {
      setReviews(prev => prev.map(r => r.id === existingReview.id ? newReview : r));
    } else {
      setReviews(prev => [newReview, ...prev]);
    }

    api.addReview(newReview)
      .then((response: any) => {
        // Response contains { review, updatedStats }
        // We need to update the movies state with the new calculated stats
        if (response.updatedStats) {
          setMovies(prevMovies => prevMovies.map(m =>
            m.id === movieId
              ? { ...m, ...response.updatedStats }
              : m
          ));
        }
      })
      .catch(error => {
        console.error("Failed to add review:", error);
        alert("Failed to add review: " + error.message);
        // Revert optimization on error
        if (existingReview) {
          setReviews(prev => prev.map(r => r.id === existingReview.id ? existingReview : r));
        } else {
          setReviews(prev => prev.filter(r => r.id !== newReview.id));
        }
      });
  };

  const deleteReview = (reviewId: string) => {
    const prevReviews = [...reviews];
    setReviews(prev => prev.filter(r => r.id !== reviewId));
    api.deleteReview(reviewId).catch(error => {
      console.error("Failed to delete review:", error);
      alert("Failed to delete review: " + error.message);
      setReviews(prevReviews);
    });
  };

  const addMovie = (movie: Movie) => {
    setMovies(prev => [...prev, movie]);
    api.addMovie(movie).catch(err => {
      console.error(err);
      alert("Failed to add movie: " + err.message);
    });
  };

  const updateMovie = (updatedMovie: Movie) => {
    setMovies(prev => prev.map(m => m.id === updatedMovie.id ? updatedMovie : m));
    api.updateMovie(updatedMovie).catch(err => {
      console.error(err);
      alert("Failed to update movie: " + err.message);
    });
  };

  const deleteMovie = (movieId: string) => {
    setMovies(prev => prev.filter(m => m.id !== movieId));
    api.deleteMovie(movieId).catch(err => {
      console.error(err);
      alert("Failed to delete movie: " + err.message);
    });
  };

  const addToWatchlist = (movieId: string) => {
    if (user && !user.watchlist.includes(movieId)) {
      const updatedUser = { ...user, watchlist: [...user.watchlist, movieId] };
      setUser(updatedUser);
      // Persist to DB
      api.updateUserWatchlist(user.id, updatedUser.watchlist).catch(err => {
        console.error("Failed to save watchlist:", err);
      });
    }
  };

  const removeFromWatchlist = (movieId: string) => {
    if (user) {
      const updatedUser = { ...user, watchlist: user.watchlist.filter(id => id !== movieId) };
      setUser(updatedUser);
      // Persist to DB
      api.updateUserWatchlist(user.id, updatedUser.watchlist).catch(err => {
        console.error("Failed to save watchlist removal:", err);
      });
    }
  };

  const scheduleMovie = (movieId: string, date: string, notes: string, invitedUsername?: string) => {
    if (!user) return;

    // We rely on backend for the ID and syncing now, but we can optimistically add if we want.
    // However, since it involves finding another user, it's safer to wait for response or just optimistic update self.
    // Let's implement fully via backend response to be safe.

    api.createSchedule(user.id, movieId, date, notes, invitedUsername)
      .then(response => {
        if (response.success && response.schedule) {
          const updatedUser = { ...user, personalSchedule: response.schedule };
          setUser(updatedUser);
          localStorage.setItem('diditslap_session', JSON.stringify(updatedUser));
          if (invitedUsername) {
            alert(`Successfully scheduled and invited ${invitedUsername}!`);
          }
        }
      })
      .catch(err => {
        console.error(err);
        alert("Failed to schedule movie: " + err.message);
      });
  };

  const unscheduleMovie = (scheduleId: string) => {
    if (!user) return;

    const updatedSchedule = user.personalSchedule.filter(i => i.id !== scheduleId);
    const updatedUser = { ...user, personalSchedule: updatedSchedule };

    setUser(updatedUser);

    // Persist to DB
    api.updateUserSchedule(user.id, updatedSchedule).catch(err => {
      console.error("Failed to save schedule removal:", err);
      alert("Failed to remove schedule from server.");
    });
  };

  const addDiscussion = (movieId: string, title: string) => {
    if (!user) return;
    const newDiscussion = {
      id: `d${Date.now()}`,
      movieId,
      userId: user.id,
      userName: user.username,
      title,
      comments: []
    };
    setDiscussions(prev => [newDiscussion, ...prev]);
    api.addDiscussion(newDiscussion).catch(error => {
      console.error(error);
      alert("Failed to add discussion: " + error.message);
      setDiscussions(prev => prev.filter(d => d.id !== newDiscussion.id));
    });
  };

  const deleteDiscussion = (threadId: string) => {
    setDiscussions(prev => prev.filter(d => d.id !== threadId));
    api.deleteDiscussion(threadId).catch(error => {
      console.error(error);
      alert("Failed to delete discussion: " + error.message);
    });
  };

  const addComment = (threadId: string, content: string) => {
    if (!user) return;
    const newComment = {
      id: `c${Date.now()}`,
      discussionId: threadId,
      userId: user.id,
      userName: user.username,
      content,
      timestamp: new Date().toISOString()
    };

    setDiscussions(prev => prev.map(t => t.id === threadId ? {
      ...t,
      comments: [...(t.comments || []), newComment]
    } : t));

    api.addComment(newComment).catch(error => {
      console.error(error);
      alert("Failed to add comment: " + error.message);
    });
  };

  const deleteComment = (threadId: string, commentId: string) => {
    setDiscussions(prev => prev.map(t => t.id === threadId ? {
      ...t,
      comments: t.comments.filter(c => c.id !== commentId)
    } : t));
    api.deleteComment(commentId).catch(console.error);
  };

  const addGroupSession = (session: GroupWatchSession) => setGroupSessions(prev => [...prev, session]);

  const cancelGroupSession = (sessionId: string) => setGroupSessions(prev => prev.filter(s => s.id !== sessionId));

  return (
    <StoreContext.Provider value={{
      movies, user, reviews, discussions, groupSessions, isLoading,
      login, logout, register, upgradeToPremium, resetPassword, checkUserExists,
      addReview, deleteReview, addMovie, updateMovie, deleteMovie,
      addToWatchlist, removeFromWatchlist, scheduleMovie, unscheduleMovie,
      addDiscussion, deleteDiscussion, addComment, deleteComment, addGroupSession, cancelGroupSession
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
};
