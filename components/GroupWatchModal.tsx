import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { X, Calendar, Users, FileText } from 'lucide-react';

interface GroupWatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  movieId: string;
  movieTitle: string;
}

const GroupWatchModal: React.FC<GroupWatchModalProps> = ({ isOpen, onClose, movieId, movieTitle }) => {
  const { user, addGroupSession } = useStore();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen || !user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addGroupSession({
      id: `g${Date.now()}`,
      movieId,
      movieTitle,
      hostId: user.id,
      hostName: `${user.firstName} ${user.lastName}`,
      scheduledDate: `${date}T${time}`,
      notes
    });
    onClose();
    // Reset form
    setDate('');
    setTime('');
    setNotes('');
    alert('Watch party scheduled successfully! Check your profile.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 rounded-xl border border-amber-500/30 w-full max-w-md shadow-2xl relative overflow-hidden">
        {/* Decor header */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-300 via-amber-500 to-amber-300"></div>
        
        <div className="flex justify-between items-center p-6 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">Schedule Watch Party</h2>
            <p className="text-amber-400 text-xs font-semibold uppercase tracking-wider">Premium Feature</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm text-slate-400 mb-1">Movie</label>
            <div className="text-lg font-bold text-white">{movieTitle}</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1"><Calendar size={12}/> DATE</label>
              <input 
                type="date" 
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1"><Calendar size={12}/> TIME</label>
              <input 
                type="time" 
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
             <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1"><Users size={12}/> INVITE FRIENDS (Emails)</label>
             <input 
                type="text" 
                placeholder="friend@example.com, buddy@example.com"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-400 focus:outline-none"
             />
             <p className="text-[10px] text-slate-500 mt-1">They will receive a notification.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1"><FileText size={12}/> NOTES</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Don't forget the popcorn!"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-400 focus:outline-none h-20 resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-900 font-bold py-3 rounded-lg transition-all shadow-lg shadow-amber-900/20"
          >
            Create Party
          </button>
        </form>
      </div>
    </div>
  );
};

export default GroupWatchModal;