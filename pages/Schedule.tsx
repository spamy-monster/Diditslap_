import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Calendar, Clock, Film, Plus, Trash2, Users, Bell } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { UserRole } from '../types';

const Schedule: React.FC = () => {
  const { user, movies, scheduleMovie, unscheduleMovie, groupSessions } = useStore();
  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [invitedUsername, setInvitedUsername] = useState('');

  if (!user) return <Navigate to="/auth" />;

  // Generate Next 7 Days
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }

  // Generate Time Slots (all hours)
  const timeSlots = [];
  for (let i = 0; i < 24; i++) {
    const hour = i.toString().padStart(2, '0');
    timeSlots.push(`${hour}:00`);
    timeSlots.push(`${hour}:30`);
  }

  // Filter out movies that are already scheduled to prevent duplicates if desired, 
  // but for now let's just show all watchlist movies.
  const watchlistMovies = movies.filter(m => user.watchlist.includes(m.id));

  // Combine Personal Schedule and Group Sessions
  const allEvents = [
    ...user.personalSchedule.map(item => ({
      id: item.id,
      type: 'personal',
      title: item.movieTitle,
      date: item.scheduledDate,
      posterUrl: movies.find(m => m.id === item.movieId)?.posterUrl || '',
      notes: item.notes,
      movieId: item.movieId,
      rawDate: new Date(item.scheduledDate),
      invitedBy: (item as any).invitedBy // Check if this property exists
    })),
    ...groupSessions.filter(s => s.hostId === user.id || true /* In real app, check invites */).map(session => {
      const movie = movies.find(m => m.id === session.movieId);
      return {
        id: session.id,
        type: 'group',
        title: session.movieTitle,
        date: session.scheduledDate,
        posterUrl: movie?.posterUrl || '',
        notes: session.notes,
        movieId: session.movieId,
        rawDate: new Date(session.scheduledDate),
        invitedBy: null
      };
    })
  ].sort((a, b) => a.rawDate.getTime() - b.rawDate.getTime());

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMovieId && date && time) {
      scheduleMovie(selectedMovieId, `${date}T${time}`, notes, invitedUsername);
      setNotes('');
      setDate('');
      setTime('');
      setInvitedUsername('');
      setSelectedMovieId('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-end border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Calendar className="text-violet-400" size={32} />
            My Watch Schedule
          </h1>
          <p className="text-slate-400 mt-2">Plan your cinematic journey.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Quick Scheduler */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="font-bold text-white mb-4 flex items-center gap-2">
              <Plus size={18} className="text-violet-400" /> Schedule a Movie
            </h3>

            <form onSubmit={handleSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase">Select from Watchlist</label>
                <select
                  value={selectedMovieId}
                  onChange={(e) => setSelectedMovieId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-violet-500 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Movie --</option>
                  {watchlistMovies.map(m => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
                {watchlistMovies.length === 0 && (
                  <p className="text-[10px] text-slate-500 mt-1">Your watchlist is empty. Add movies first!</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 uppercase">Date</label>
                  <select
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-violet-500 focus:outline-none"
                    required
                  >
                    <option value="">-- Date --</option>
                    {dates.map(d => (
                      <option key={d} value={d}>{new Date(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 uppercase">Time</label>
                  <select
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-violet-500 focus:outline-none"
                    required
                  >
                    <option value="">-- Time --</option>
                    {timeSlots.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase">Invite Friend (Optional)</label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 focus-within:border-violet-500 transition-colors">
                  <Users size={14} className="text-slate-500" />
                  <input
                    type="text"
                    value={invitedUsername}
                    onChange={(e) => setInvitedUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full bg-transparent text-white text-sm focus:outline-none border-none p-0 placeholder-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Popcorn flavor? Viewing buddy?"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-violet-500 focus:outline-none h-20 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={!selectedMovieId || !date || !time}
                className="w-full bg-violet-600 hover:bg-violet-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-2 rounded-lg transition-all"
              >
                Add to Schedule
              </button>
            </form>
          </div>

          {/* Quick List Watchlist */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="font-bold text-slate-300 mb-4 text-sm uppercase tracking-wider">Watchlist Quick View</h3>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {watchlistMovies.map(movie => (
                <div key={movie.id} className="flex gap-3 items-center group">
                  <img src={movie.posterUrl} alt="" className="w-10 h-14 object-cover rounded bg-slate-800" />
                  <div className="flex-grow min-w-0">
                    <div className="text-sm font-medium text-slate-200 truncate">{movie.title}</div>
                    <div className="text-xs text-slate-500">{movie.runtime} min</div>
                  </div>
                  <button
                    onClick={() => setSelectedMovieId(movie.id)}
                    className="text-xs text-violet-400 hover:text-violet-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Select
                  </button>
                </div>
              ))}
              {watchlistMovies.length === 0 && <p className="text-sm text-slate-500 italic">No movies in watchlist.</p>}
            </div>
          </div>
        </div>

        {/* Right Column: Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-white mb-6">Upcoming Timeline</h2>

          <div className="relative border-l-2 border-slate-800 ml-4 space-y-8 pl-8">
            {allEvents.length === 0 ? (
              <div className="py-12 text-slate-500 italic">
                No upcoming movies scheduled. Use the form to plan your viewing!
              </div>
            ) : (
              allEvents.map((event, index) => {
                const isGroup = event.type === 'group';
                const isInvited = !!event.invitedBy;

                return (
                  <div key={event.id} className="relative group">
                    {/* Timeline Dot */}
                    <div className={`absolute -left-[41px] top-0 w-5 h-5 rounded-full border-4 border-slate-950 ${isGroup || isInvited ? 'bg-amber-500' : 'bg-violet-500'}`}></div>

                    {/* Date Header */}
                    <div className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">
                      {event.rawDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                    </div>

                    {/* Card */}
                    <div className={`bg-slate-900 border ${isGroup || isInvited ? 'border-amber-500/30' : 'border-slate-800'} rounded-xl p-5 hover:border-opacity-100 transition-all flex gap-5 shadow-lg`}>
                      <img src={event.posterUrl} alt={event.title} className="w-16 h-24 object-cover rounded shadow-md bg-slate-800" />

                      <div className="flex-grow">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                              {event.title}
                              {(isGroup || isInvited) && <span className="bg-amber-500/20 text-amber-400 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1"><Users size={10} /> {isInvited ? `INVITE: ${event.invitedBy}` : 'PARTY'}</span>}
                            </h3>
                            <div className="flex items-center gap-2 text-sm text-slate-400 mt-1">
                              <Clock size={14} /> {event.rawDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              <span className="text-slate-600">•</span>
                              {isGroup ? 'Hosted Session' : (isInvited ? 'Invited Event' : 'Personal Viewing')}
                            </div>
                          </div>

                          {!isGroup && (
                            <button
                              onClick={() => unscheduleMovie(event.id)}
                              className="text-slate-600 hover:text-red-400 transition-colors p-1"
                              title="Remove from schedule"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>

                        {event.notes && (
                          <div className="mt-3 bg-slate-950/50 p-3 rounded-lg text-sm text-slate-300 italic border border-slate-800/50">
                            "{event.notes}"
                          </div>
                        )}

                        {/* Removed the Set Reminder button as requested */}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Schedule;
