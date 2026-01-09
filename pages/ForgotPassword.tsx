
import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { api } from '../services/apiService';
import { useNavigate, Link } from 'react-router-dom';
import { KeyRound, Mail, Lock, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Steps: 'identify' (email) -> 'verify' (code) -> 'reset' (password) -> 'success'
  const [step, setStep] = useState<'identify' | 'verify' | 'reset' | 'success'>('identify');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  // Step 1: Send Verification Code
  const handleIdentify = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await api.forgotPassword(email);
      setStep('verify');
    } catch (err: any) {
      setError(err.message || "We couldn't find an account with that email address.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify Code
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await api.verifyResetCode(email, code);
      setStep('reset');
    } catch (err: any) {
      setError(err.message || "Invalid code. Please check your console logs.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 4) {
      setError("Password must be at least 4 characters long.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await api.resetPassword(email, code, newPassword);
      setStep('success');
    } catch (err: any) {
      setError(err.message || "Failed to reset password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center animate-fade-in px-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">

        {step !== 'success' && (
          <Link to="/auth" className="absolute top-6 left-6 text-slate-500 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
        )}

        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-violet-600/10 rounded-full flex items-center justify-center mb-4">
            {step === 'success' ? (
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            ) : (
              <KeyRound className="w-8 h-8 text-violet-500" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-white text-center">
            {step === 'identify' && 'Forgot Password?'}
            {step === 'verify' && 'Verify It\'s You'}
            {step === 'reset' && 'Create New Password'}
            {step === 'success' && 'Password Updated'}
          </h2>
          <p className="text-slate-400 text-sm mt-2 text-center">
            {step === 'identify' && "Enter your email to verify your identity."}
            {step === 'verify' && `We sent a verification code to the server console for ${email}`}
            {step === 'reset' && "Enter your new password below."}
            {step === 'success' && 'Your account password has been successfully reset.'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex items-center gap-3 text-red-400 text-sm animate-shake">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {step === 'identify' && (
          <form onSubmit={handleIdentify} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-violet-500 focus:outline-none transition-colors"
                  placeholder="name@example.com"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading || !email}
              className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 rounded-lg transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Send Code'}
            </button>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Verification Code</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-violet-500 focus:outline-none transition-colors tracking-[0.5em] text-center font-mono"
                  placeholder="000000"
                  maxLength={6}
                  required
                  disabled={isLoading}
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-2 text-center">Check your terminal/console for the 6-digit code.</p>
            </div>
            <button
              type="submit"
              disabled={isLoading || code.length !== 6}
              className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 rounded-lg transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Verify Code'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-violet-500 focus:outline-none transition-colors"
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-violet-500 focus:outline-none transition-colors"
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 rounded-lg transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 'success' && (
          <div className="space-y-4">
            <button
              onClick={() => navigate('/auth')}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-lg transition-all"
            >
              Back to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
