import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, Phone, User, KeyRound, Info, GraduationCap, School } from 'lucide-react';

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup } = useAuth();
  
  const [isLogin, setIsLogin] = useState(location.pathname === '/login');
  const [role, setRole] = useState('student'); // 'student' or 'teacher'

  useEffect(() => {
    setIsLogin(location.pathname === '/login');
  }, [location.pathname]);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSwitchTab = (newRole) => {
    setRole(newRole);
    setError('');
    setSuccess('');
  };

  const handleSwitchMode = () => {
    setError('');
    setSuccess('');
    if (isLogin) {
      navigate('/signup');
    } else {
      navigate('/login');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      if (isLogin) {
        const user = await login(email, password, role);
        if (user.role === 'teacher') {
          navigate('/dashboard');
        } else {
          navigate('/student/dashboard');
        }
      } else {
        await signup(email, password, role, studentId, phone);
        setSuccess('Signup successful! You can now log in.');
        setIsLogin(true);
        // Clean fields
        setPassword('');
      }
    } catch (err) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-6 px-4">
      <div className="w-full max-w-md glass-panel p-8 relative overflow-hidden transition-all duration-500 hover:border-slate-600/80">
        
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-secondary/10 blur-3xl pointer-events-none"></div>

        <div className="text-center mb-8 relative z-10">
          <h2 className="text-3xl font-extrabold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-slate-400 mt-2 text-sm">
            {isLogin 
              ? 'Sign in to access student dropout predictions' 
              : 'Register to monitor or view student risk scores'}
          </p>
        </div>

        {/* Segmented Control / Tab System */}
        <div className="flex bg-slate-800/80 p-1 rounded-xl mb-8 border border-slate-700/50 relative z-10">
          <button
            onClick={() => handleSwitchTab('student')}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
              role === 'student'
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GraduationCap size={16} />
            {isLogin ? 'Student Login' : 'Student Sign-Up'}
          </button>
          <button
            onClick={() => handleSwitchTab('teacher')}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
              role === 'teacher'
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <School size={16} />
            {isLogin ? 'Faculty Login' : 'Faculty Sign-Up'}
          </button>
        </div>

        {/* Error & Success Messages */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm flex items-start gap-2 animate-shake">
            <Info size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-xl bg-success/10 border border-success/30 text-success text-sm flex items-start gap-2 animate-fade-in">
            <Info size={16} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          {/* Student ID Field (Only for Student Role) */}
          {role === 'student' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Student ID</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <User size={18} />
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. STU1001"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                />
              </div>
            </div>
          )}

          {/* Email Field (Always present) */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">
              {isLogin && role === 'student' ? 'Student ID or Email Address' : 'Email Address'}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Mail size={18} />
              </span>
              <input
                type={isLogin && role === 'student' ? 'text' : 'email'}
                required
                placeholder={isLogin && role === 'student' ? 'e.g. STU1001 or you@school.edu' : 'you@school.edu'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
              />
            </div>
          </div>

          {/* Phone Number Field (Only for Student Role) */}
          {role === 'student' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Phone Number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Phone size={18} />
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. +1234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                />
              </div>
            </div>
          )}

          {/* Password Field (Always present) */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Lock size={18} />
              </span>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary py-3 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all relative z-10 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? (
              <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <KeyRound size={18} />
                <span>{isLogin ? 'Log In' : 'Sign Up'}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center relative z-10">
          <button
            onClick={handleSwitchMode}
            className="text-xs font-semibold text-primary hover:text-secondary transition-colors"
          >
            {isLogin 
              ? "Don't have an account? Sign Up" 
              : "Already have an account? Log In"}
          </button>
        </div>
      </div>
    </div>
  );
}
