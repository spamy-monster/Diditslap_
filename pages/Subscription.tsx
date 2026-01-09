import React from 'react';
import { useStore } from '../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import { Check, Crown, Users, TrendingUp, Shield, Star } from 'lucide-react';
import { UserRole } from '../types';

const Subscription: React.FC = () => {
  const { user, upgradeToPremium } = useStore();
  const navigate = useNavigate();

  const handleUpgrade = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    upgradeToPremium();
    alert('Welcome to Premium! You can now host watch parties and see advanced stats.');
    navigate('/profile');
  };

  const isPremium = user?.role === UserRole.PREMIUM;

  return (
    <div className="max-w-6xl mx-auto py-12">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
          Experience Cinema <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-500">Unleashed</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Unlock the full potential of DiDitSlap. Dive deeper into analysis, connect with friends, and customize your journey.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Free Plan */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-slate-700"></div>
          <h2 className="text-2xl font-bold text-white mb-2">Explorer</h2>
          <div className="text-4xl font-bold text-slate-200 mb-6">$0 <span className="text-sm font-normal text-slate-500">/ month</span></div>

          <ul className="space-y-4 mb-8 flex-grow">
            <li className="flex items-start gap-3 text-slate-300">
              <Check className="text-slate-500 shrink-0" size={20} />
              <span>Browse and discover movies</span>
            </li>
            <li className="flex items-start gap-3 text-slate-300">
              <Check className="text-slate-500 shrink-0" size={20} />
              <span>Rate movies on 7 aspects</span>
            </li>
            <li className="flex items-start gap-3 text-slate-300">
              <Check className="text-slate-500 shrink-0" size={20} />
              <span>Join community discussions</span>
            </li>
            <li className="flex items-start gap-3 text-slate-300">
              <Check className="text-slate-500 shrink-0" size={20} />
              <span>Create personal watchlist</span>
            </li>
          </ul>

          <button
            className="w-full bg-slate-800 text-slate-400 font-bold py-3 rounded-xl cursor-default"
            disabled
          >
            Current Plan
          </button>
        </div>

        {/* Premium Plan */}
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-500/30 rounded-2xl p-8 flex flex-col relative overflow-hidden shadow-2xl shadow-amber-900/20 transform md:-translate-y-4">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-300 to-orange-500"></div>
          <div className="absolute top-4 right-4 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-900 text-xs font-bold px-3 py-1 rounded-full">
            RECOMMENDED
          </div>

          <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
            CinePhile Pro <Crown size={24} className="text-amber-400" fill="currentColor" />
          </h2>
          <div className="text-4xl font-bold text-white mb-6">₹1,999<span className="text-sm font-normal text-slate-400">/ month</span></div>

          <ul className="space-y-4 mb-8 flex-grow">
            <li className="flex items-start gap-3 text-white">
              <div className="bg-amber-400/20 p-1 rounded-full"><Users className="text-amber-400" size={14} /></div>
              <span>Host <strong>Group Watch Parties</strong> with friends</span>
            </li>
            <li className="flex items-start gap-3 text-white">
              <div className="bg-amber-400/20 p-1 rounded-full"><TrendingUp className="text-amber-400" size={14} /></div>
              <span>Advanced <strong>Stats & Insights</strong></span>
            </li>
            <li className="flex items-start gap-3 text-white">
              <div className="bg-amber-400/20 p-1 rounded-full"><Crown className="text-amber-400" size={14} /></div>
              <span><strong>Premium Badge</strong> on your profile</span>
            </li>
            <li className="flex items-start gap-3 text-white">
              <div className="bg-amber-400/20 p-1 rounded-full"><Star className="text-amber-400" size={14} /></div>
              <span>Priority access to new features</span>
            </li>
          </ul>

          {isPremium ? (
            <button
              className="w-full bg-green-500/20 text-green-400 border border-green-500/50 font-bold py-3 rounded-xl cursor-default flex items-center justify-center gap-2"
            >
              <Check size={20} /> Plan Active
            </button>
          ) : (
            <button
              onClick={handleUpgrade}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-900 font-bold py-3 rounded-xl transition-all shadow-lg shadow-amber-900/20"
            >
              Upgrade Now
            </button>
          )}
          <p className="text-center text-xs text-slate-500 mt-4">7-day money-back guarantee. Cancel anytime.</p>
        </div>
      </div>
    </div>
  );
};

export default Subscription;