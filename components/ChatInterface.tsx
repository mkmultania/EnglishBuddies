import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Chat, GenerateContentResponse, Content, Part } from "@google/genai";
import { Persona, ChatMessage, UserProfile } from '../types';
import { Send, ArrowLeft, Loader2, Trash2, Info, Lightbulb, Sparkles, X, Mic, MicOff } from 'lucide-react';

interface ChatInterfaceProps {
  persona: Persona;
  user: UserProfile;
  onBack: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ persona, user, onBack }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Suggestions State
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Voice Input State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const visualizerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>(0);
  
  // Storage key for this specific conversation pair
  const storageKey = `chat_history_${user.id}_${persona.id}`;

  // 1. Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            // Convert string timestamps back to Date objects
            const hydrated = parsed.map((m: any) => ({
                ...m,
                timestamp: new Date(m.timestamp)
            }));
            setMessages(hydrated);
        } catch (e) {
            console.error("Failed to load chat history", e);
        }
    }
  }, [storageKey]);

  // 2. Save history on change
  useEffect(() => {
    if (messages.length > 0) {
        localStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, storageKey]);

  // 3. Initialize AI Chat
  useEffect(() => {
    const initChat = async () => {
      if (!process.env.API_KEY) return;
      
      const savedMessages = JSON.parse(localStorage.getItem(storageKey) || '[]');
      
      // Convert saved messages to Gemini 'Content' format for history
      const history: Content[] = savedMessages
        .filter((m: any) => m.id !== 'init') // Skip internal init markers if any
        .map((m: any) => ({
            role: m.role,
            parts: [{ text: m.text } as Part]
        }));

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const genderContext = user.gender && user.gender !== 'Prefer not to say' ? `Gender: ${user.gender}.` : '';
      const nationalityContext = user.nationality ? `Nationality: ${user.nationality}.` : '';
      
      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        history: history, // Pass restored history here
        config: {
          systemInstruction: `You are ${persona.name}, a ${persona.age} year old from ${persona.location}. 
          Your bio: ${persona.bio}. 
          Interests: ${persona.interests.join(', ')}.
          
          You are talking to a user named ${user.name}. 
          ${genderContext}
          ${nationalityContext}
          They are a ${user.proficiency} English learner. Native language: ${user.nativeLanguage}.
          Their bio: ${user.bio}.

          Goal: Help ${user.name} practice English conversation naturally. 
          Be friendly, encouraging, and ask follow-up questions.
          If ${user.name} makes a mistake, politely correct them but prioritize the flow of conversation.
          Adjust your vocabulary complexity to match their ${user.proficiency} level.
          ${persona.systemInstruction}`,
        },
      });
      setChatSession(chat);
      
      // Only send initial greeting if history is empty
      if (savedMessages.length === 0) {
          setIsLoading(true);
          try {
            const res = await chat.sendMessage({ message: `Hi, I'm ${user.name}. I'd like to practice English.` });
            const text = res.text || "Hi there! I'd love to chat with you.";
            setMessages([{
              id: Date.now().toString(),
              role: 'model',
              text: text,
              timestamp: new Date()
            }]);
          } catch (e) {
            console.error(e);
          } finally {
            setIsLoading(false);
          }
      }
    };
    initChat();
  }, [persona, user, storageKey]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Cleanup voice on unmount
  useEffect(() => {
    return () => {
        stopListening();
    };
  }, []);

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setIsListening(true);

      // Audio Context for Visualizer
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.5;
      audioContextRef.current = audioContext;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVisualizer = () => {
         if (!analyser || !isListening) return;
         
         analyser.getByteFrequencyData(dataArray);
         // Calculate average volume
         let sum = 0;
         for (let i = 0; i < dataArray.length; i++) {
             sum += dataArray[i];
         }
         const vol = sum / dataArray.length;
         
         // Directly update DOM for performance
         if (visualizerRef.current) {
            // Map 0-255 to scale 1.0 - 1.5
            const scale = 1 + (vol / 255) * 0.5;
            const opacity = Math.min(0.8, Math.max(0.1, vol / 200));
            visualizerRef.current.style.transform = `scale(${scale})`;
            visualizerRef.current.style.opacity = `${opacity}`;
         }
         
         animationFrameRef.current = requestAnimationFrame(updateVisualizer);
      };
      // Start loop
      updateVisualizer();

      // Speech Recognition Setup
      if ('webkitSpeechRecognition' in window) {
        const recognition = new (window as any).webkitSpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                }
            }
            if (finalTranscript) {
                setInput(prev => {
                    const trailingSpace = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
                    return prev + trailingSpace + finalTranscript;
                });
            }
        };
        
        recognition.onerror = (e: any) => {
            console.error("Recognition error", e);
            stopListening();
        };
        
        recognition.start();
        recognitionRef.current = recognition;
      }

    } catch (e) {
      console.error("Mic failed", e);
      setIsListening(false);
    }
  };

  const stopListening = () => {
     setIsListening(false);
     if (mediaStreamRef.current) {
         mediaStreamRef.current.getTracks().forEach(t => t.stop());
         mediaStreamRef.current = null;
     }
     if (audioContextRef.current) {
         audioContextRef.current.close();
         audioContextRef.current = null;
     }
     if (recognitionRef.current) {
         recognitionRef.current.stop();
         recognitionRef.current = null;
     }
     if (animationFrameRef.current) {
         cancelAnimationFrame(animationFrameRef.current);
     }
     // Reset visualizer
     if (visualizerRef.current) {
        visualizerRef.current.style.transform = 'scale(1)';
        visualizerRef.current.style.opacity = '0';
     }
  };

  const toggleMic = async () => {
    if (isListening) {
      stopListening();
    } else {
      await startListening();
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !chatSession || isLoading) return;

    // Stop listening if sending
    if (isListening) stopListening();

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setShowSuggestions(false); // Hide suggestions if open

    try {
      const result = await chatSession.sendMessageStream({ message: userMsg.text });
      
      let fullText = '';
      const botMsgId = (Date.now() + 1).toString();
      
      // Add placeholder for stream
      setMessages(prev => [...prev, {
        id: botMsgId,
        role: 'model',
        text: '',
        timestamp: new Date()
      }]);

      for await (const chunk of result) {
        const c = chunk as GenerateContentResponse;
        if (c.text) {
            fullText += c.text;
            setMessages(prev => prev.map(m => m.id === botMsgId ? { ...m, text: fullText } : m));
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "Sorry, I lost connection. Could you say that again?",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
      if(window.confirm("Are you sure you want to clear this conversation?")) {
          localStorage.removeItem(storageKey);
          setMessages([]);
          // Force reload to reset AI context
          window.location.reload(); 
      }
  };

  const handleGenerateSuggestions = async () => {
    if (isSuggesting) return;
    
    // Toggle off if already showing
    if (showSuggestions) {
        setShowSuggestions(false);
        return;
    }

    setIsSuggesting(true);
    setShowSuggestions(true);
    setSuggestions([]); 
    
    try {
        if (!process.env.API_KEY) return;
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        const prompt = `
            Generate 3 short, natural, and engaging conversation starters for a user named ${user.name} 
            (English proficiency: ${user.proficiency}) to say to a persona named ${persona.name}.
            
            Persona Context:
            - Interests: ${persona.interests.join(', ')}
            - Bio: ${persona.bio}
            - Location: ${persona.location}
            
            User Context:
            - Native Language: ${user.nativeLanguage}
            
            The starters should be questions or comments related to the persona's interests or location.
            Keep them simple and easy to say (under 15 words).
            Return ONLY the 3 sentences, separated by newlines. No numbering.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        
        const text = response.text || '';
        const lines = text.split('\n')
            .map(line => line.replace(/^[\d\-\.\)]+\s*/, '').trim())
            .filter(line => line.length > 0)
            .slice(0, 3);
            
        setSuggestions(lines.length > 0 ? lines : ["Tell me more about your hobbies.", "What is it like living there?", "What do you do for fun?"]);
    } catch (e) {
        console.error("Failed to generate suggestions", e);
        setSuggestions(["Tell me more about your hobbies.", "What is it like living there?", "What do you do for fun?"]);
    } finally {
        setIsSuggesting(false);
    }
  };

  const handleSelectSuggestion = (text: string) => {
    setInput(text);
    setShowSuggestions(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl relative">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-800/50 backdrop-blur-md">
        <div className="flex items-center">
            <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-full transition-colors mr-2">
            <ArrowLeft size={20} />
            </button>
            <div className="relative">
            <img src={persona.avatar} alt={persona.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500" />
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-800"></div>
            </div>
            <div className="ml-3">
            <h3 className="font-semibold text-lg leading-tight">{persona.name}</h3>
            <p className="text-xs text-slate-400 flex items-center gap-1">
                Online from {persona.location}
            </p>
            </div>
        </div>
        <button 
            onClick={handleClearHistory}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
            title="Clear Conversation"
        >
            <Trash2 size={18} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-slate-900 to-slate-900/50">
        {messages.length === 0 && !isLoading && (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-4 opacity-50">
                <Info size={48} />
                <p className="text-sm">Start the conversation!</p>
            </div>
        )}
        
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 shadow-md ${
              msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-br-sm' 
                : 'bg-slate-700 text-slate-100 rounded-bl-sm'
            }`}>
              <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">{msg.text}</p>
              <span className="text-[10px] opacity-50 mt-1 block text-right">
                {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (messages.length === 0 || messages[messages.length - 1].role === 'user') && (
           <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="bg-slate-700 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
             </div>
           </div>
        )}
      </div>

      {/* Input Section with Suggestions */}
      <div className="p-4 border-t border-slate-700 bg-slate-800/50 relative">
        
        {/* Suggestions Panel */}
        {showSuggestions && (
            <div className="absolute bottom-full left-0 right-0 mx-4 mb-2 p-4 bg-slate-800/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-200 z-10">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                        <Sparkles size={14} /> Conversation Starters
                    </div>
                    <button 
                        onClick={() => setShowSuggestions(false)}
                        className="text-slate-500 hover:text-white transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>
                
                {isSuggesting ? (
                    <div className="flex flex-col items-center justify-center py-6 text-slate-400 gap-3">
                        <Loader2 className="animate-spin text-indigo-500" size={24} />
                        <span className="text-sm font-medium">Brewing ideas...</span>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {suggestions.map((s, i) => (
                            <button
                                key={i}
                                onClick={() => handleSelectSuggestion(s)}
                                className="text-left text-sm text-slate-200 hover:text-white bg-slate-700/50 hover:bg-indigo-600/20 border border-slate-600 hover:border-indigo-500/50 rounded-xl px-4 py-3 transition-all active:scale-[0.99]"
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        )}

        <div className="flex items-end gap-3">
          {/* User Avatar & Voice Visualizer */}
          <div className="relative flex-shrink-0 mb-1 group">
               {/* Visualizer Glow Ring */}
               <div 
                  ref={visualizerRef}
                  className="absolute inset-0 rounded-full bg-green-500 blur-md transition-transform duration-75 ease-out"
                  style={{ opacity: 0, transform: 'scale(1)' }} 
               />
               
               <img 
                 src={user.avatar} 
                 alt={user.name} 
                 className="w-10 h-10 rounded-full object-cover border-2 border-slate-600 bg-slate-800 relative z-10" 
               />

               {/* Mic Toggle Badge */}
               <button 
                  onClick={toggleMic}
                  className={`absolute -bottom-1 -right-1 z-20 rounded-full p-1 border border-slate-900 shadow-sm transition-all duration-300 ${isListening ? 'bg-red-500 text-white' : 'bg-slate-700 text-slate-400 hover:bg-indigo-600 hover:text-white'}`}
                  title={isListening ? "Stop Listening" : "Start Voice Dictation"}
               >
                   {isListening ? <Mic size={12} className="animate-pulse" /> : <MicOff size={12} />}
               </button>
          </div>

          {/* Input Bar */}
          <div className="flex-1 flex items-center gap-2 bg-slate-900/50 border border-slate-600 rounded-2xl px-2 py-1.5 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all">
            <button 
                onClick={handleGenerateSuggestions}
                disabled={isLoading}
                className={`p-2 rounded-xl transition-all ${
                    showSuggestions 
                    ? 'bg-yellow-400/20 text-yellow-400' 
                    : 'text-slate-400 hover:text-yellow-400 hover:bg-yellow-400/10'
                }`}
                title="Get Conversation Ideas"
            >
                <Lightbulb size={18} className={showSuggestions ? "fill-current" : ""} />
            </button>

            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isListening ? "Listening..." : `Message ${persona.name}...`}
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm text-white placeholder-slate-500 min-w-0"
            />
            
            <button 
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 rounded-xl transition-all text-white shadow-lg shadow-indigo-500/20"
            >
                <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;