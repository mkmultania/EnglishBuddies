import React, { useState, useEffect, useMemo } from 'react';
import { Persona, AppState, UserProfile } from './types';
import ChatInterface from './components/ChatInterface';
import LiveCall from './components/LiveCall';
import AuthScreen from './components/AuthScreen';
import ProfileEditor from './components/ProfileEditor';
import { MessageCircle, Phone, Video, Globe2, Users, Sparkles, LogOut, Edit, Zap, Search, Shield, X, Heart } from 'lucide-react';
import { getAvatarUrl } from './utils/avatar';

// --- DATA GENERATION CONSTANTS ---

const INDIAN_CITIES = [
  'Mumbai, Maharashtra', 'Delhi, India', 'Bangalore, Karnataka', 'Hyderabad, Telangana', 
  'Chennai, Tamil Nadu', 'Kolkata, West Bengal', 'Pune, Maharashtra', 'Jaipur, Rajasthan', 
  'Ahmedabad, Gujarat', 'Surat, Gujarat', 'Lucknow, UP', 'Chandigarh, India', 
  'Kochi, Kerala', 'Indore, MP', 'Bhopal, MP', 'Patna, Bihar', 'Ludhiana, Punjab', 
  'Agra, UP', 'Nashik, Maharashtra', 'Vadodara, Gujarat'
];

const INDIAN_MALE_NAMES = [
  "Aarav", "Vihaan", "Arjun", "Sai", "Rohan", "Vikram", "Aditya", "Karan", "Siddharth", 
  "Rahul", "Amit", "Suresh", "Deepak", "Manoj", "Ravi", "Anil", "Sanjay", "Manish", 
  "Prakash", "Ajay", "Varun", "Nikhil", "Gaurav", "Harsh", "Kabir", "Dhruv", "Ishaan", 
  "Pranav", "Vivaan", "Aryan", "Rishabh", "Dev", "Yash", "Kunal", "Sameer", "Raj", "Alok"
];

const INDIAN_FEMALE_NAMES = [
  "Diya", "Ananya", "Priya", "Neha", "Pooja", "Sneha", "Nisha", "Anjali", "Meera", 
  "Kavya", "Ishita", "Riya", "Saanvi", "Aditi", "Nandini", "Shruti", "Tanvi", "Roshni", 
  "Kriti", "Simran", "Pallavi", "Swati", "Aisha", "Fatima", "Zara", "Sana", "Komal", 
  "Divya", "Shreya", "Nikita", "Priti", "Deepika"
];

const INTERESTS_POOL = [
  'Cricket', 'Bollywood', 'Coding', 'Yoga', 'Street Food', 'Travel', 'Music', 'Reading', 
  'Startups', 'Badminton', 'Photography', 'Cooking', 'History', 'Politics', 'Gaming', 
  'Art', 'Meditation', 'Fashion', 'Technology', 'Hiking'
];

// Fallback data in case generation fails
const FALLBACK_PERSONAS: Persona[] = [
  {
      id: 'p_core_1', name: 'Priya', age: 23, location: 'Mumbai, India',
      bio: 'Fashion student who loves Bollywood and street food.',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=core1&facialHairProbability=0', 
      voiceName: 'Kore',
      interests: ['Fashion', 'Bollywood', 'Shopping'],
      systemInstruction: "You are Priya from Mumbai. Energetic, uses Indian English idioms."
  },
  {
      id: 'p_core_2', name: 'Rahul', age: 28, location: 'Bangalore, India',
      bio: 'Techie at a startup. Obsessed with cricket and coffee.',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=core2&facialHairProbability=20', 
      voiceName: 'Charon',
      interests: ['Coding', 'Cricket', 'Coffee'],
      systemInstruction: "You are Rahul from Bangalore. Tech-savvy, logical, loves cricket."
  }
];

const generatePersonasSafe = (): Persona[] => {
  try {
    const personas: Persona[] = [];
    
    // 1. Specific Featured Personas
    personas.push(
      {
        id: 'p_core_1', name: 'Priya', age: 23, location: 'Mumbai, India',
        bio: 'Fashion student who loves Bollywood and street food.',
        avatar: getAvatarUrl('Priya', 'Female', 'core1'), voiceName: 'Kore',
        interests: ['Fashion', 'Bollywood', 'Shopping'],
        systemInstruction: "You are Priya from Mumbai. Energetic, uses Indian English idioms. You love talking about movies and fashion."
      },
      {
        id: 'p_core_2', name: 'Rahul', age: 28, location: 'Bangalore, India',
        bio: 'Techie at a startup. Obsessed with cricket and coffee.',
        avatar: getAvatarUrl('Rahul', 'Male', 'core2'), voiceName: 'Charon',
        interests: ['Coding', 'Cricket', 'Coffee'],
        systemInstruction: "You are Rahul from Bangalore. Tech-savvy, logical, loves cricket. You speak clearly and professionally."
      }
    );

    // 2. Generate ~43 Random Indian Personas
    const indianTarget = 43; 

    for (let i = 0; i < indianTarget; i++) {
      const isMale = Math.random() > 0.5;
      const nameList = isMale ? INDIAN_MALE_NAMES : INDIAN_FEMALE_NAMES;
      const firstName = nameList[Math.floor(Math.random() * nameList.length)] || "Friend";
      const name = `${firstName} ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}.`;
      const city = INDIAN_CITIES[Math.floor(Math.random() * INDIAN_CITIES.length)] || "India";
      const age = 19 + Math.floor(Math.random() * 25);
      const gender = isMale ? 'Male' : 'Female';
      
      const myInterests: string[] = [];
      while(myInterests.length < 3) {
          const int = INTERESTS_POOL[Math.floor(Math.random() * INTERESTS_POOL.length)];
          if(!myInterests.includes(int)) myInterests.push(int);
      }

      const bioTemplates = [
          `I am a software engineer living in ${city.split(',')[0]}.`,
          `Student at university in ${city.split(',')[0]}. love ${myInterests[0]?.toLowerCase() || 'learning'}.`,
          `Working in finance. In my free time I like ${myInterests[1]?.toLowerCase() || 'reading'}.`,
          `Aspiring artist from ${city.split(',')[0]}. Let's chat!`,
          `Big cricket fan! Living in ${city.split(',')[0]}.`,
          `I love traveling and exploring new places in India.`,
          `Learning English to study abroad. Currently in ${city.split(',')[0]}.`
      ];
      const bio = bioTemplates[Math.floor(Math.random() * bioTemplates.length)];

      personas.push({
        id: `gen_in_${i}`,
        name: name,
        age: age,
        location: city,
        bio: bio,
        avatar: getAvatarUrl(firstName, gender as any, `seed_${name}_${i}`),
        voiceName: isMale ? 'Puck' : 'Kore',
        interests: myInterests,
        systemInstruction: `You are ${name}, a ${age}-year-old from ${city}. You are friendly and polite. You speak English with a natural Indian accent. You like ${myInterests.join(', ')}. Keep conversations casual.`
      });
    }

    // 3. Generate 5 International Personas
    const intlData = [
      { name: 'Emma', loc: 'London, UK', gender: 'Female' },
      { name: 'Jack', loc: 'New York, USA', gender: 'Male' },
      { name: 'Sofia', loc: 'Barcelona, Spain', gender: 'Female' },
      { name: 'Kenji', loc: 'Tokyo, Japan', gender: 'Male' },
      { name: 'Liam', loc: 'Sydney, Australia', gender: 'Male' }
    ];

    intlData.forEach((d, i) => {
       personas.push({
          id: `gen_intl_${i}`,
          name: d.name,
          age: 22 + i * 2,
          location: d.loc,
          bio: `Hello from ${d.loc.split(',')[0]}! Excited to meet new people.`,
          avatar: getAvatarUrl(d.name, d.gender as any, `intl_${i}`),
          voiceName: d.gender === 'Male' ? 'Fenrir' : 'Kore',
          interests: ['Travel', 'Culture', 'Language'],
          systemInstruction: `You are ${d.name} from ${d.loc}. You are helpful and friendly.`
       });
    });

    return personas;
  } catch (e) {
    console.error("Failed to generate personas:", e);
    return FALLBACK_PERSONAS;
  }
};

const DB_KEY = 'lingua_users_db_v1';
const SESSION_KEY = 'lingua_active_session_v1';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    view: 'auth',
    user: null,
    selectedPersona: null,
    callType: null,
  });
  
  // Memoize personas so they are stable across renders but generated safely
  const PERSONAS = useMemo(() => generatePersonasSafe(), []);

  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Modals state
  const [activeModal, setActiveModal] = useState<'privacy' | 'terms' | 'contact' | null>(null);

  useEffect(() => {
    const storedSession = localStorage.getItem(SESSION_KEY);
    if (storedSession) {
      try {
        const user = JSON.parse(storedSession);
        // Validate user against DB to ensure they still exist and sync is correct
        let dbUsers: any[] = [];
        try {
            dbUsers = JSON.parse(localStorage.getItem(DB_KEY) || '[]');
        } catch { dbUsers = []; }

        const dbUser = dbUsers.find((u: any) => u.id === user.id);

        if (dbUser) {
            // Update session with latest DB data (e.g. if edited elsewhere)
            setState(prev => ({ ...prev, view: 'home', user: dbUser }));
        } else if (user && user.email) {
            // Edge case: In session but missing from DB (cleared cache?). 
            // Treat valid session object as truth and restore to DB.
            console.warn("User in session but missing from DB. Restoring...");
            dbUsers.push(user);
            localStorage.setItem(DB_KEY, JSON.stringify(dbUsers));
            setState(prev => ({ ...prev, view: 'home', user }));
        } else {
            localStorage.removeItem(SESSION_KEY);
        }
      } catch (e) {
        localStorage.removeItem(SESSION_KEY);
      }
    }
  }, []);

  const handleLogin = (user: UserProfile) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    setState({ view: 'home', user, selectedPersona: null, callType: null });
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setState({ view: 'auth', user: null, selectedPersona: null, callType: null });
  };

  const handleUpdateProfile = (updatedUser: UserProfile) => {
    try {
      // 1. Update Session
      localStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser));
      
      // 2. Update Database
      let users: any[] = [];
      try {
        const dbJSON = localStorage.getItem(DB_KEY);
        users = dbJSON ? JSON.parse(dbJSON) : [];
      } catch (e) {
        // If DB is corrupt, reset it to empty array to allow saving
        console.error("Database corrupted, resetting", e);
        users = [];
      }
      
      const userIndex = users.findIndex((u: any) => u.id === updatedUser.id);
      
      if (userIndex !== -1) {
          // CRITICAL: Merge new data into existing user to preserve password!
          // updatedUser (from editor) does not contain password.
          // users[userIndex] (from DB) does.
          // { ...users[userIndex], ...updatedUser } keeps the password.
          users[userIndex] = { ...users[userIndex], ...updatedUser };
      } else {
          // If not found in DB, just add the new object
          users.push(updatedUser);
      }
      
      localStorage.setItem(DB_KEY, JSON.stringify(users));
      
      // 3. Update State
      setState(prev => ({ ...prev, user: updatedUser }));
      setShowProfileEditor(false);
    } catch (e) {
      console.error("Failed to save profile:", e);
      alert("Could not save profile changes. Local storage might be full.");
    }
  };

  const handleStartChat = (persona: Persona) => {
    setState(prev => ({ ...prev, view: 'chat', selectedPersona: persona, callType: null }));
  };

  const handleStartCall = (persona: Persona, type: 'audio' | 'video') => {
    setState(prev => ({ ...prev, view: 'call', selectedPersona: persona, callType: type }));
  };

  const handleRandomCall = () => {
    setIsSearching(true);
    setTimeout(() => {
        const randomPersona = PERSONAS[Math.floor(Math.random() * PERSONAS.length)];
        setIsSearching(false);
        handleStartCall(randomPersona, 'video');
    }, 2000);
  };

  const handleBack = () => {
    setState(prev => ({ ...prev, view: 'home', selectedPersona: null, callType: null }));
  };

  const renderModal = () => {
      if (!activeModal) return null;
      
      const content = {
          privacy: {
              title: "Privacy Policy",
              body: "At EnglishBuddies, we value your privacy. \n\n1. Data Collection: We do not store your video or audio on our servers. All processing is done via secure APIs.\n2. Local Storage: Your chat history and profile are stored locally on your device.\n3. AI Interactions: Conversations are processed by Google's Gemini API for the purpose of generating responses."
          },
          terms: {
              title: "Terms of Service",
              body: "By using EnglishBuddies, you agree to:\n\n1. Be respectful to all users and AI personas.\n2. Not use the service for illegal activities.\n3. Understand that AI responses may sometimes be inaccurate.\n4. You must be at least 13 years old to use this service."
          },
          contact: {
              title: "Contact Support",
              body: "Need help? Found a bug?\n\nEmail us at: support@englishbuddies.ai\n\nOr report a specific issue with a persona directly in the chat interface."
          }
      }[activeModal];

      return (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setActiveModal(null)}>
              <div className="bg-slate-800 rounded-2xl max-w-md w-full p-6 border border-slate-700 shadow-2xl relative" onClick={e => e.stopPropagation()}>
                  <button onClick={() => setActiveModal(null)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
                      <X size={20} />
                  </button>
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                      <Shield className="text-indigo-400" size={24} />
                      {content.title}
                  </h3>
                  <div className="text-slate-300 whitespace-pre-line leading-relaxed text-sm">
                      {content.body}
                  </div>
                  <button onClick={() => setActiveModal(null)} className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white font-medium">
                      Close
                  </button>
              </div>
          </div>
      );
  };

  // --- VIEWS ---

  if (state.view === 'auth' || !state.user) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  if (state.view === 'chat' && state.selectedPersona) {
    return (
      <div className="h-screen w-full bg-slate-900 md:p-4">
        <ChatInterface 
          persona={state.selectedPersona} 
          user={state.user} 
          onBack={handleBack} 
        />
      </div>
    );
  }

  if (state.view === 'call' && state.selectedPersona && state.callType) {
    return (
      <div className="h-screen w-full bg-black">
        <LiveCall 
          persona={state.selectedPersona} 
          user={state.user}
          isVideo={state.callType === 'video'}
          onEndCall={handleBack} 
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-indigo-500/30 flex flex-col">
      {showProfileEditor && (
        <ProfileEditor 
          user={state.user} 
          onSave={handleUpdateProfile} 
          onCancel={() => setShowProfileEditor(false)} 
        />
      )}
      
      {renderModal()}

      <div className="flex-1 max-w-7xl mx-auto p-4 md:p-6 w-full">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
            <div className="text-center md:text-left">
              <h1 className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 flex items-center justify-center md:justify-start gap-3">
                <Globe2 className="text-indigo-400" size={36} />
                EnglishBuddies
              </h1>
              <p className="text-slate-400 mt-2 text-lg">Connect & Practice English Live</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 bg-slate-800/80 backdrop-blur-sm border border-slate-700 pl-2 pr-4 py-1.5 rounded-full shadow-lg">
                  <img src={state.user?.avatar} alt="Me" className="w-9 h-9 rounded-full bg-slate-700 border border-slate-600 object-cover" />
                  <div className="flex flex-col">
                      <span className="text-sm font-bold text-white leading-none">{state.user?.name}</span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider">{state.user?.proficiency}</span>
                  </div>
              </div>
              
              <div className="flex items-center gap-2 bg-slate-800/50 rounded-full p-1 border border-slate-700">
                  <button 
                      onClick={() => setShowProfileEditor(true)}
                      className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-full transition-all"
                      title="Edit Profile"
                  >
                      <Edit size={18} />
                  </button>
                  <div className="w-px h-6 bg-slate-700"></div>
                  <button 
                      onClick={handleLogout}
                      className="p-2.5 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-full transition-all"
                      title="Sign Out"
                  >
                      <LogOut size={18} />
                  </button>
              </div>
            </div>
          </div>

          {/* Hero */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-3xl p-6 md:p-8 shadow-2xl mb-10 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>
              
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div>
                      <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Ready to practice?</h2>
                      <p className="text-indigo-100 max-w-md">Instantly connect with a random partner for a live conversation and boost your confidence.</p>
                  </div>
                  <button 
                      onClick={handleRandomCall}
                      className="px-8 py-4 bg-white text-indigo-600 rounded-full font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center gap-3 whitespace-nowrap"
                  >
                      <Zap className="fill-indigo-600" />
                      Quick Match
                  </button>
              </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
              <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                  <Users className="text-indigo-400" size={20} />
                  Online Partners
              </h3>
              <div className="flex gap-3">
                  <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full text-xs font-medium text-green-400">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      {PERSONAS.length} Online
                  </div>
              </div>
          </div>
        </header>

        {/* Personas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
          {PERSONAS.map((persona) => (
            <div key={persona.id} className="bg-slate-800/40 backdrop-blur-sm rounded-2xl overflow-hidden border border-slate-700/50 hover:border-indigo-500/50 hover:bg-slate-800/60 transition-all duration-300 group hover:shadow-xl hover:shadow-indigo-500/10 flex flex-col">
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={persona.avatar} 
                  alt={persona.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-90"></div>
                <div className="absolute bottom-3 left-4 right-4">
                  <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-white leading-tight">{persona.name}, {persona.age}</h3>
                      <img src={`https://flagcdn.com/w40/${persona.location.includes('India') ? 'in' : persona.location.includes('UK') ? 'gb' : persona.location.includes('USA') ? 'us' : 'in'}.png`} alt="flag" className="w-6 rounded shadow-sm opacity-80" />
                  </div>
                  <p className="text-xs text-indigo-300 font-medium flex items-center gap-1 mt-1">
                      <Sparkles size={12} /> {persona.location}
                  </p>
                </div>
              </div>
              
              <div className="p-4 flex-1 flex flex-col">
                <p className="text-slate-300 text-sm mb-4 leading-relaxed flex-1 line-clamp-2">{persona.bio}</p>
                <div className="flex flex-wrap gap-1.5 mb-5 h-16 overflow-hidden">
                    {persona.interests.slice(0, 3).map((int, i) => (
                        <span key={i} className="text-[10px] font-medium px-2.5 py-1 bg-slate-700/50 border border-slate-600/50 rounded-full text-slate-300 whitespace-nowrap">{int}</span>
                    ))}
                </div>
                <div className="flex gap-2 mt-auto">
                  <button 
                      onClick={() => handleStartChat(persona)}
                      className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-colors border border-slate-600 hover:border-slate-500"
                  >
                    <MessageCircle size={16} /> Chat
                  </button>
                  <button 
                      onClick={() => handleStartCall(persona, 'audio')}
                      className="bg-slate-700 hover:bg-indigo-600 text-white px-3.5 rounded-xl transition-colors border border-slate-600 hover:border-indigo-500"
                      title="Audio Call"
                  >
                    <Phone size={18} />
                  </button>
                  <button 
                      onClick={() => handleStartCall(persona, 'video')}
                      className="bg-slate-700 hover:bg-indigo-600 text-white px-3.5 rounded-xl transition-colors border border-slate-600 hover:border-indigo-500"
                      title="Video Call"
                  >
                    <Video size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {isSearching && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4 animate-in fade-in duration-300">
              <div className="relative w-32 h-32 mb-8">
                  <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full animate-ping"></div>
                  <div className="absolute inset-0 border-4 border-indigo-500 rounded-full animate-spin border-t-transparent"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                      <Search className="text-white w-10 h-10" />
                  </div>
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">Finding Partner...</h2>
              <p className="text-slate-400">Connecting you to someone interesting</p>
          </div>
        )}
      </div>

      {/* FOOTER */}
      <footer className="bg-slate-950/50 border-t border-slate-800 py-10 mt-auto">
          <div className="max-w-7xl mx-auto px-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-8">
                  <div>
                      <h4 className="flex items-center gap-2 font-bold text-white mb-4">
                          <Globe2 className="text-indigo-500" /> EnglishBuddies
                      </h4>
                      <p className="text-slate-400 text-sm leading-relaxed max-w-xs">
                          Connecting learners worldwide through the power of AI conversation. Practice anytime, anywhere.
                      </p>
                  </div>
                  <div>
                      <h4 className="font-semibold text-white mb-4">Community</h4>
                      <ul className="space-y-2 text-sm text-slate-400">
                          <li><button onClick={() => setActiveModal('terms')} className="hover:text-indigo-400 transition-colors">Guidelines</button></li>
                          <li><button onClick={() => setActiveModal('contact')} className="hover:text-indigo-400 transition-colors">Safety Center</button></li>
                          <li><button onClick={() => setActiveModal('contact')} className="hover:text-indigo-400 transition-colors">Report Issue</button></li>
                      </ul>
                  </div>
                  <div>
                      <h4 className="font-semibold text-white mb-4">Legal</h4>
                      <ul className="space-y-2 text-sm text-slate-400">
                          <li><button onClick={() => setActiveModal('privacy')} className="hover:text-indigo-400 transition-colors">Privacy Policy</button></li>
                          <li><button onClick={() => setActiveModal('terms')} className="hover:text-indigo-400 transition-colors">Terms of Service</button></li>
                      </ul>
                  </div>
              </div>
              <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500">
                  <p>&copy; {new Date().getFullYear()} EnglishBuddies AI. All rights reserved.</p>
                  <div className="flex items-center gap-4 mt-4 md:mt-0">
                      <Heart size={14} className="text-red-900" />
                      <span>Made for English Learners</span>
                  </div>
              </div>
          </div>
      </footer>
    </div>
  );
};

export default App;