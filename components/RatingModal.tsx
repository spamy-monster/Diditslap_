import React, { useState, useEffect } from 'react';
import { AspectRating, ASPECT_LABELS, VibeType, VIBE_CONFIG } from '../types';
import { X } from 'lucide-react';

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (aspects: AspectRating, review: string, vibe: VibeType) => void;
  movieTitle: string;
  initialAspects?: AspectRating;
  initialReview?: string;
  initialVibe?: VibeType;
}

const RatingModal: React.FC<RatingModalProps> = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  movieTitle,
  initialAspects,
  initialReview,
  initialVibe
}) => {
  const [aspects, setAspects] = useState<AspectRating>({
    story: 5, direction: 5, acting: 5, music: 5,
    cinematography: 5, emotionalImpact: 5, rewatchValue: 5
  });
  const [review, setReview] = useState('');
  const [selectedVibe, setSelectedVibe] = useState<VibeType>('worthTheSlap');

  useEffect(() => {
    if (isOpen) {
      if (initialAspects) setAspects(initialAspects);
      else setAspects({
        story: 5, direction: 5, acting: 5, music: 5,
        cinematography: 5, emotionalImpact: 5, rewatchValue: 5
      });
      
      setReview(initialReview || '');
      setSelectedVibe(initialVibe || 'worthTheSlap');
    }
  }, [isOpen, initialAspects, initialReview, initialVibe]);

  if (!isOpen) return null;

  const handleSliderChange = (key: keyof AspectRating, value: number) => {
    setAspects(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(aspects, review, selectedVibe);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 rounded-xl border border-slate-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl custom-scrollbar">
        <div className="flex justify-between items-center p-6 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
          <h2 className="text-xl font-bold text-white">Rate: <span className="text-violet-400">{movieTitle}</span></h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          
          {/* Section 1: Aspect Ratings */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800 pb-2">1. Aspect Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              {(Object.keys(aspects) as Array<keyof AspectRating>).map((key) => (
                <div key={key} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <label className="font-medium text-slate-300">{ASPECT_LABELS[key]}</label>
                    <span className={`font-bold ${aspects[key] >= 8 ? 'text-green-400' : aspects[key] >= 5 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {aspects[key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={aspects[key]}
                    onChange={(e) => handleSliderChange(key, parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-violet-500 hover:accent-violet-400"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Vibe Rating */}
          <div className="space-y-4">
             <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800 pb-2">2. What's the Vibe?</h3>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {(Object.entries(VIBE_CONFIG) as [VibeType, typeof VIBE_CONFIG[VibeType]][]).map(([key, config]) => (
                   <button
                     key={key}
                     type="button"
                     onClick={() => setSelectedVibe(key)}
                     className={`p-3 rounded-xl border transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
                       selectedVibe === key 
                         ? `bg-[#13151b] border-[${config.color}] shadow-lg` 
                         : 'bg-slate-900 border-slate-700 hover:border-slate-500 opacity-70 hover:opacity-100'
                     }`}
                     style={{ 
                       borderColor: selectedVibe === key ? config.color : undefined,
                       boxShadow: selectedVibe === key ? `0 0 15px ${config.color}30` : undefined
                     }}
                   >
                     <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }}></div>
                     <span className="text-xs font-bold text-white text-center">{config.label}</span>
                   </button>
                ))}
             </div>
          </div>

          {/* Section 3: Review */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800 pb-2 mb-4">3. Written Review</h3>
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Why is this movie a masterpiece (or a disaster)?..."
              className="w-full h-32 bg-slate-800 border border-slate-700 rounded-lg p-3 text-slate-200 focus:outline-none focus:border-violet-500 resize-none"
            />
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              className="bg-violet-600 hover:bg-violet-500 text-white px-8 py-3 rounded-lg font-bold transition-all shadow-lg shadow-violet-900/20"
            >
              {initialAspects ? 'Update Evaluation' : 'Submit Evaluation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RatingModal;