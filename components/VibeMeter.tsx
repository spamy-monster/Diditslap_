import React from 'react';
import { VibeType, VIBE_CONFIG } from '../types';

interface VibeMeterProps {
   counts: Record<VibeType, number>;
}

const VibeMeter: React.FC<VibeMeterProps> = ({ counts }) => {
   // Safe check for counts
   const safeCounts = counts || { slappedHard: 0, worthTheSlap: 0, softSlap: 0, missedTheSlap: 0 };

   // Cast Object.values to number[] to ensure reduce works correctly and returns a number
   const totalVotes = (Object.values(safeCounts) as number[]).reduce((a, b) => a + b, 0);

   // Weighted score logic for the gauge position
   // Slapped Hard (100%), Worth (75%), Soft (40%), Missed (0%)
   let weightedScore = 0;
   if (totalVotes > 0) {
      weightedScore =
         weightedScore =
         (safeCounts.slappedHard * 100 +
            safeCounts.worthTheSlap * 75 +
            safeCounts.softSlap * 40 +
            safeCounts.missedTheSlap * 0) / totalVotes;
   }

   // Calculate percentages for legend
   const getPercent = (count: number) => totalVotes === 0 ? 0 : Math.round((count / totalVotes) * 100);

   // SVG Gauge Math
   const radius = 80;
   const strokeWidth = 12;
   const circumference = Math.PI * radius; // Semi-circle circumference
   const progress = Math.min(Math.max(weightedScore, 0), 100);
   const strokeDashoffset = circumference - (progress / 100) * circumference;

   return (
      <div className="bg-[#0B0D14] border border-slate-800 rounded-xl p-6 flex flex-col items-center">
         <h3 className="text-white font-bold mb-4 w-full text-left">Slap Meter</h3>

         {/* Gauge Container */}
         <div className="relative w-64 h-36 flex justify-center overflow-hidden">
            <svg width="200" height="120" viewBox="0 0 200 120" className="overflow-visible">
               {/* Definitions for gradient */}
               <defs>
                  <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                     <stop offset="0%" stopColor="#22c55e" /> {/* Green start */}
                     <stop offset="100%" stopColor="#a855f7" /> {/* Purple end */}
                  </linearGradient>
               </defs>

               {/* Background Track */}
               <path
                  d="M 20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
               />

               {/* Progress Arc */}
               <path
                  d="M 20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="url(#gaugeGradient)"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-out"
               />
            </svg>

            {/* Center Text */}
            <div className="absolute bottom-2 text-center w-full px-2">
               {totalVotes > 0 ? (
                  <>
                     <div className="text-4xl font-bold text-white tracking-tighter" style={{ textShadow: '0 0 10px rgba(168, 85, 247, 0.5)' }}>
                        {Math.round(weightedScore)}%
                     </div>
                     <div className="text-xs text-slate-400 mt-1">
                        {totalVotes} Votes
                     </div>
                  </>
               ) : (
                  <div className="text-sm font-bold text-slate-400 tracking-wide mt-8">
                     No Ratings Yet
                  </div>
               )}
            </div>
         </div>

         {/* Legend / Stats */}
         <div className="w-full grid grid-cols-2 gap-y-3 gap-x-2 mt-4">
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full" style={{ backgroundColor: VIBE_CONFIG.slappedHard.color }}></div>
               <span className="text-xs text-slate-300">{VIBE_CONFIG.slappedHard.label} <span className="font-bold text-white">{getPercent(safeCounts.slappedHard)}%</span></span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full" style={{ backgroundColor: VIBE_CONFIG.worthTheSlap.color }}></div>
               <span className="text-xs text-slate-300">{VIBE_CONFIG.worthTheSlap.label} <span className="font-bold text-white">{getPercent(safeCounts.worthTheSlap)}%</span></span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full" style={{ backgroundColor: VIBE_CONFIG.softSlap.color }}></div>
               <span className="text-xs text-slate-300">{VIBE_CONFIG.softSlap.label} <span className="font-bold text-white">{getPercent(safeCounts.softSlap)}%</span></span>
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full" style={{ backgroundColor: VIBE_CONFIG.missedTheSlap.color }}></div>
               <span className="text-xs text-slate-300">{VIBE_CONFIG.missedTheSlap.label} <span className="font-bold text-white">{getPercent(safeCounts.missedTheSlap)}%</span></span>
            </div>
         </div>
      </div>
   );
};

export default VibeMeter;