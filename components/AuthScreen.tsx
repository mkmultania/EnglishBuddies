import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Globe2, Mail, Lock, User, Sparkles, ArrowRight, Loader2, Flag, Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
import { getAvatarUrl } from '../utils/avatar';

interface AuthScreenProps {
  onLogin: (user: UserProfile) => void;
}

const DB_KEY = 'lingua_users_db_v1';

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [nationality, setNationality] = useState('');
  const [nativeLanguage, setNativeLanguage] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Prefer not to say'>('Prefer not to say');
  const [proficiency, setProficiency] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');

  const switchTab = (tab: 'signin' | 'signup') => {
      setActiveTab(tab);
      setError('');
      // Optional: Clear form or keep it? Keeping it is usually friendlier if they clicked wrong tab.
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Clean inputs
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    // Simulate network delay for better UX feel
    await new Promise(resolve => setTimeout(resolve, 600));

    try {
      let dbUsers: any[] = [];
      try {
        dbUsers = JSON.parse(localStorage.getItem(DB_KEY) || '[]');
      } catch (err) {
        console.warn("User database corrupted or empty, resetting.", err);
        dbUsers = [];
      }

      if (activeTab === 'signin') {
        // --- LOGIN LOGIC ---
        if (!cleanEmail || !cleanPassword) {
            throw new Error('Please enter your email and password.');
        }

        // Robust check: safely access properties and normalize
        const foundUser = dbUsers.find((u: any) => u.email?.toLowerCase() === cleanEmail);
        
        if (!foundUser) {
           throw new Error('Account not found. Please switch to "Create Account" to sign up first.');
        }

        if (foundUser.password !== cleanPassword) {
           throw new Error('Incorrect password. Please try again.');
        }

        // Success
        onLogin(foundUser);

      } else {
        // --- SIGNUP LOGIC ---
        if (!name.trim() || !cleanEmail || !cleanPassword || !nationality.trim() || !nativeLanguage.trim()) {
            throw new Error('Please fill in all required fields (Name, Email, Password, Nationality, Language).');
        }

        if (dbUsers.find((u: any) => u.email?.toLowerCase() === cleanEmail)) {
            throw new Error('This email is already registered. Please switch to "Sign In".');
        }
        
        const newUser: UserProfile & { password: string } = {
          id: Date.now().toString(),
          name: name.trim(),
          email: cleanEmail,
          avatar: getAvatarUrl(name, gender),
          bio: bio.trim() || 'I am learning English!',
          nationality: nationality.trim(),
          nativeLanguage: nativeLanguage.trim(), 
          gender,
          proficiency,
          password: cleanPassword 
        };

        const updatedUsers = [...dbUsers, newUser];
        localStorage.setItem(DB_KEY, JSON.stringify(updatedUsers));
        
        onLogin(newUser);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950">
      <div className="bg-slate-800/80 backdrop-blur-2xl rounded-3xl border border-slate-700 shadow-2xl flex overflow-hidden max-w-5xl w-full min-h-[650px] relative">
        
        {/* Decorative Background Elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

        {/* Left Side - Brand & Info */}
        <div className="hidden lg:flex flex-1 bg-indigo-600 relative overflow-hidden flex-col justify-between p-12">
           <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1543269865-cbf427effbad?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80')] bg-cover bg-center opacity-20 mix-blend-overlay"></div>
           <div className="absolute inset-0 bg-gradient-to-b from-indigo-600/60 to-slate-900/90"></div>
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 text-white mb-8">
               <Globe2 size={40} className="text-cyan-300" />
               <span className="text-3xl font-bold tracking-tight">EnglishBuddies</span>
             </div>
             <h1 className="text-4xl font-extrabold text-white mb-6 leading-tight">
               Master English through <br/> <span className="text-cyan-300">Real Conversation</span>
             </h1>
             <p className="text-indigo-100 text-lg font-light leading-relaxed max-w-md">
               Join a community of learners and AI personas. Practice speaking, listening, and video calling in a safe, judgment-free zone.
             </p>
           </div>

           <div className="relative z-10 grid gap-6">
             <div className="flex items-center gap-4 text-white/90 bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
               <div className="w-10 h-10 rounded-full bg-cyan-400/20 flex items-center justify-center text-cyan-300">
                 <Sparkles size={20} />
               </div>
               <div>
                 <h3 className="font-bold text-white">AI-Powered Practice</h3>
                 <p className="text-xs text-indigo-200">Talk to 50+ unique personas instantly.</p>
               </div>
             </div>
           </div>
        </div>

        {/* Right Side - Auth Form */}
        <div className="flex-1 p-6 md:p-12 flex flex-col justify-center overflow-y-auto max-h-screen relative z-10">
          <div className="max-w-md mx-auto w-full">
            
            {/* Header / Tabs */}
            <div className="mb-8">
                <div className="flex gap-6 mb-6 border-b border-slate-700">
                    <button 
                        onClick={() => switchTab('signin')}
                        className={`pb-3 text-lg font-semibold transition-all flex items-center gap-2 ${activeTab === 'signin' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <LogIn size={20} /> Sign In
                    </button>
                    <button 
                        onClick={() => switchTab('signup')}
                        className={`pb-3 text-lg font-semibold transition-all flex items-center gap-2 ${activeTab === 'signup' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <UserPlus size={20} /> Create Account
                    </button>
                </div>

                <h2 className="text-2xl font-bold text-white mb-2">
                    {activeTab === 'signin' ? 'Welcome Back!' : 'Get Started'}
                </h2>
                <p className="text-slate-400">
                    {activeTab === 'signin' ? 'Please sign in to continue your progress.' : 'Create your profile to start talking with people.'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Sign Up Specific Fields */}
              {activeTab === 'signup' && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-300 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3.5 text-slate-500" size={18} />
                      <input 
                        type="text" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full bg-slate-900/50 border border-slate-600 rounded-xl py-3 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Common Fields */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 text-slate-500" size={18} />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-slate-900/50 border border-slate-600 rounded-xl py-3 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-slate-500" size={18} />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-900/50 border border-slate-600 rounded-xl py-3 pl-10 pr-12 text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-600"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300 transition-colors p-1"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* More Sign Up Fields */}
              {activeTab === 'signup' && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-500 space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">Nationality</label>
                        <div className="relative">
                            <Flag className="absolute left-3 top-3.5 text-slate-500" size={18} />
                            <input 
                            type="text" 
                            value={nationality}
                            onChange={(e) => setNationality(e.target.value)}
                            placeholder="e.g. Indian"
                            className="w-full bg-slate-900/50 border border-slate-600 rounded-xl py-3 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-600"
                            />
                        </div>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">Native Lang</label>
                        <div className="relative">
                            <Globe2 className="absolute left-3 top-3.5 text-slate-500" size={18} />
                            <input 
                            type="text" 
                            value={nativeLanguage}
                            onChange={(e) => setNativeLanguage(e.target.value)}
                            placeholder="e.g. Hindi"
                            className="w-full bg-slate-900/50 border border-slate-600 rounded-xl py-3 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-600"
                            />
                        </div>
                     </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">Gender</label>
                    <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-700">
                      {(['Male', 'Female', 'Prefer not to say'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setGender(opt)}
                          className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                            gender === opt 
                              ? 'bg-indigo-600 text-white shadow-md' 
                              : 'text-slate-400 hover:text-white hover:bg-slate-800'
                          }`}
                        >
                          {opt === 'Prefer not to say' ? 'Other' : opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 ml-1 uppercase tracking-wide">English Level</label>
                    <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-700">
                      {(['Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setProficiency(level)}
                          className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                            proficiency === level 
                              ? 'bg-indigo-600 text-white shadow-md' 
                              : 'text-slate-400 hover:text-white hover:bg-slate-800'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex gap-3 animate-in fade-in slide-in-from-top-2">
                    <div className="min-w-[4px] bg-red-500 rounded-full"></div>
                    <p className="text-red-300 text-sm font-medium">{error}</p>
                </div>
              )}

              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white py-4 rounded-xl font-bold text-lg shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-6"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : (
                  <>
                    {activeTab === 'signin' ? 'Sign In to Account' : 'Create Free Account'}
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 text-center text-slate-500 text-sm">
                By continuing, you agree to EnglishBuddies <a href="#" className="text-slate-400 hover:underline">Terms of Service</a>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;