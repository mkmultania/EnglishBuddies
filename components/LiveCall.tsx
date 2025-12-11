import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { Persona, UserProfile } from '../types';
import { Mic, MicOff, Video, VideoOff, PhoneOff, AlertCircle, Loader2, Volume2, Clock } from 'lucide-react';
import { createAudioBlob, decodeAudioData } from '../utils/audio';

interface LiveCallProps {
  persona: Persona;
  user: UserProfile;
  isVideo: boolean;
  onEndCall: () => void;
}

const LiveCall: React.FC<LiveCallProps> = ({ persona, user, isVideo, onEndCall }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(isVideo);
  const [error, setError] = useState<string | null>(null);
  const [remoteVolume, setRemoteVolume] = useState(0); // 0-100
  const [localVolume, setLocalVolume] = useState(0); // 0-100
  const [duration, setDuration] = useState(0); // Call duration in seconds

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Audio Context Refs
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Playback Refs
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Session Promise
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  
  // Video Loop Ref
  const videoIntervalRef = useRef<number | null>(null);

  // Timer Effect
  useEffect(() => {
    let interval: number;
    if (isConnected) {
      interval = window.setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isConnected]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    let active = true;

    const startCall = async () => {
      try {
        if (!process.env.API_KEY) {
            throw new Error("API Key missing");
        }

        // 1. Setup Output Audio Context (The one that plays sound)
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const outputAc = new AudioContextClass({ sampleRate: 24000 }); 
        
        // Safety: Resume if suspended (common in strict browsers)
        if (outputAc.state === 'suspended') {
            await outputAc.resume().catch(() => console.warn("Auto-resume failed, waiting for user interaction"));
        }
        
        // Add state change listener to auto-recover
        outputAc.onstatechange = () => {
             if (outputAc.state === 'suspended') outputAc.resume();
        };
        
        outputAudioContextRef.current = outputAc;
        nextStartTimeRef.current = outputAc.currentTime;

        // 2. Get Media Stream (Microphone & Camera)
        const constraints = { 
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                sampleRate: 16000 // Requesting 16k helps, though browser might ignore
            }, 
            video: isVideo ? { width: 640, height: 360, facingMode: 'user' } : false 
        };
        
        let stream: MediaStream;
        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
            throw new Error("Microphone/Camera permission denied. Please allow access to make a call.");
        }
        
        streamRef.current = stream;

        if (isVideo && videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // 3. Initialize Gemini Live Client
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        const genderContext = user.gender && user.gender !== 'Prefer not to say' ? `User Gender: ${user.gender}.` : '';
        const nationalityContext = user.nationality ? `User Nationality: ${user.nationality}.` : '';

        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: persona.voiceName } }
                },
                systemInstruction: `You are ${persona.name}, talking to ${user.name} via a video/voice call.
                ${user.name} is a ${user.proficiency} level English learner. 
                ${genderContext}
                ${nationalityContext}
                Your goal: Have a natural, engaging conversation. 
                Bio: ${persona.bio}.
                React visibly to what you hear (via your tone). Keep responses concise (1-3 sentences) to maintain a conversational pace.`,
            },
            callbacks: {
                onopen: async () => {
                    if (!active) return;
                    setIsConnected(true);
                    
                    // Start Input Stream handling
                    const inputAc = new AudioContextClass({ sampleRate: 16000 });
                    if (inputAc.state === 'suspended') await inputAc.resume();
                    inputAudioContextRef.current = inputAc;

                    const source = inputAc.createMediaStreamSource(stream);
                    const processor = inputAc.createScriptProcessor(2048, 1, 1);
                    
                    inputSourceRef.current = source;
                    processorRef.current = processor;

                    processor.onaudioprocess = (e) => {
                        const inputData = e.inputBuffer.getChannelData(0);
                        
                        // Calculate Local Volume (RMS)
                        if (isMicOn) {
                            let sum = 0;
                            // Undersample for performance
                            for(let i = 0; i < inputData.length; i += 10) {
                                sum += inputData[i] * inputData[i];
                            }
                            const rms = Math.sqrt(sum / (inputData.length / 10));
                            // Smooth decay, fast attack
                            setLocalVolume(prev => Math.max(rms * 400, prev * 0.8)); 
                        } else {
                            setLocalVolume(0);
                        }

                        if (!isMicOn) return; 
                        
                        const pcmBlob = createAudioBlob(inputData);
                        sessionPromiseRef.current?.then(session => {
                            try {
                                session.sendRealtimeInput({ media: pcmBlob });
                            } catch (e) {
                                // Ignore send errors if closing
                            }
                        });
                    };

                    source.connect(processor);
                    processor.connect(inputAc.destination);
                },
                onmessage: async (msg: LiveServerMessage) => {
                    if (!active) return;

                    // Handle Audio Output
                    const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                    if (base64Audio && outputAudioContextRef.current) {
                        try {
                            const ctx = outputAudioContextRef.current;
                            const buffer = await decodeAudioData(base64Audio, ctx);
                            
                            const source = ctx.createBufferSource();
                            source.buffer = buffer;
                            source.connect(ctx.destination);
                            
                            // Remote Volume Visualizer
                            const dataArray = buffer.getChannelData(0);
                            let sum = 0;
                            const step = Math.floor(dataArray.length / 20) || 1;
                            for(let i=0; i < dataArray.length; i+=step) sum += Math.abs(dataArray[i]);
                            setRemoteVolume(Math.min(100, (sum / (dataArray.length/step)) * 800)); 

                            source.onended = () => {
                                sourcesRef.current.delete(source);
                                if (sourcesRef.current.size === 0) setRemoteVolume(0);
                            };

                            const now = ctx.currentTime;
                            // Buffer logic to prevent overlap or huge gaps
                            const startTime = Math.max(now, nextStartTimeRef.current);
                            source.start(startTime);
                            
                            nextStartTimeRef.current = startTime + buffer.duration;
                            sourcesRef.current.add(source);

                        } catch (e) {
                            console.error("Audio decode error", e);
                        }
                    }

                    if (msg.serverContent?.interrupted) {
                        sourcesRef.current.forEach(s => {
                            try { s.stop(); } catch(e) {}
                        });
                        sourcesRef.current.clear();
                        if (outputAudioContextRef.current) {
                            nextStartTimeRef.current = outputAudioContextRef.current.currentTime;
                        }
                        setRemoteVolume(0);
                    }
                },
                onclose: () => {
                    if(active) onEndCall();
                },
                onerror: (err) => {
                    console.error(err);
                    // Don't hard disconnect on minor errors, just warn
                    // if(active) setError("Connection unstable...");
                }
            }
        });

        sessionPromiseRef.current = sessionPromise;

        // 4. Video Transmission Loop
        if (isVideo) {
             videoIntervalRef.current = window.setInterval(() => {
                if (!canvasRef.current || !videoRef.current || !isCamOn) return;
                const ctx = canvasRef.current.getContext('2d');
                if (ctx && videoRef.current.videoWidth > 0) {
                    canvasRef.current.width = videoRef.current.videoWidth;
                    canvasRef.current.height = videoRef.current.videoHeight;
                    ctx.drawImage(videoRef.current, 0, 0);
                    
                    // Send heavily compressed JPEG to save bandwidth/tokens
                    const base64 = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
                    
                    sessionPromiseRef.current?.then(session => {
                         session.sendRealtimeInput({ 
                            media: { mimeType: 'image/jpeg', data: base64 } 
                        });
                    });
                }
             }, 1000); 
        }

      } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to start call");
      }
    };

    startCall();

    return () => {
        active = false;
        if (videoIntervalRef.current) clearInterval(videoIntervalRef.current);
        sessionPromiseRef.current?.then(session => session.close()); 
        streamRef.current?.getTracks().forEach(t => t.stop());
        processorRef.current?.disconnect();
        inputSourceRef.current?.disconnect();
        outputAudioContextRef.current?.close();
        inputAudioContextRef.current?.close();
        sourcesRef.current.forEach(s => s.stop());
    };
  }, []); 

  return (
    <div className="flex flex-col h-full w-full bg-black relative overflow-hidden md:rounded-2xl shadow-2xl">
      {/* Main Area */}
      <div className="flex-1 relative flex flex-col items-center justify-center">
        
        {/* Call Timer Overlay */}
        <div className="absolute top-6 left-6 z-30 bg-slate-900/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-2 shadow-lg">
           <Clock size={16} className="text-indigo-400" />
           <span className="font-mono text-white text-sm font-medium tracking-wider">
             {formatDuration(duration)}
           </span>
        </div>

        {/* Background Effects */}
        <div className="absolute inset-0 z-0">
             {/* Dynamic background based on who is talking */}
            <div className={`absolute inset-0 transition-opacity duration-500 ${remoteVolume > 10 ? 'opacity-30' : 'opacity-10'} bg-gradient-to-b from-indigo-900/50 to-purple-900/50`}></div>
        </div>

        {/* Persona Avatar (Center) */}
        <div className="flex flex-col items-center justify-center z-10 relative transition-all duration-300">
            <div className="relative">
                {/* Glow Ring */}
                <div 
                    className="absolute inset-0 rounded-full blur-2xl bg-indigo-500 transition-all duration-100 ease-out"
                    style={{ 
                        transform: `scale(${1 + remoteVolume/60})`,
                        opacity: 0.3 + (remoteVolume/150)
                    }}
                ></div>
                
                <img 
                    src={persona.avatar} 
                    alt={persona.name} 
                    className="w-36 h-36 md:w-56 md:h-56 rounded-full object-cover border-4 border-white/10 shadow-2xl relative z-10" 
                />
                
                {/* Status Badge */}
                <div className="absolute bottom-2 right-2 z-20 bg-slate-900/80 backdrop-blur px-3 py-1 rounded-full border border-white/10 flex items-center gap-2 shadow-lg">
                    {isConnected ? (
                        <>
                           <div className="flex gap-0.5 items-end h-3">
                                <div className="w-1 bg-green-500 rounded-full animate-[bounce_1s_infinite]" style={{height: '60%'}}></div>
                                <div className="w-1 bg-green-500 rounded-full animate-[bounce_1s_infinite_0.2s]" style={{height: '100%'}}></div>
                                <div className="w-1 bg-green-500 rounded-full animate-[bounce_1s_infinite_0.4s]" style={{height: '40%'}}></div>
                           </div>
                           <span className="text-xs font-semibold text-white">Live</span>
                        </>
                    ) : (
                        <>
                           <Loader2 className="w-3 h-3 animate-spin text-yellow-400" />
                           <span className="text-xs text-slate-300">Connecting...</span>
                        </>
                    )}
                </div>
            </div>
            
            <div className="mt-8 text-center">
                <h2 className="text-3xl font-bold text-white tracking-tight">{persona.name}</h2>
                <p className="text-indigo-200/60 text-sm mt-1 font-medium tracking-wide uppercase">
                    {persona.location}
                </p>
            </div>
        </div>

        {/* User Video (PIP) */}
        {isVideo && (
            <div className="absolute top-4 right-4 w-[120px] md:w-[200px] aspect-[3/4] md:aspect-video bg-slate-800 rounded-xl overflow-hidden border-2 border-slate-700/50 shadow-2xl z-20 transition-all hover:scale-105">
                 <video 
                    ref={videoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className={`w-full h-full object-cover ${!isCamOn ? 'hidden' : ''} transform scale-x-[-1]`} 
                 />
                 {!isCamOn && (
                     <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 bg-slate-900">
                         <VideoOff size={24} />
                         <span className="text-[10px] mt-2 uppercase tracking-widest">Camera Off</span>
                     </div>
                 )}
            </div>
        )}
        
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Error Toast */}
        {error && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-full flex items-center gap-3 text-sm z-30 shadow-xl animate-in fade-in slide-in-from-top-5">
                <AlertCircle size={18} />
                <span className="font-medium">{error}</span>
            </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="bg-slate-900/90 backdrop-blur-xl p-6 pb-8 md:pb-6 flex flex-col gap-4 z-20 border-t border-white/5">
        
        {/* Mic Level Indicator (User Feedback) */}
        <div className="flex justify-center">
            <div className="h-1 w-32 bg-slate-800 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-green-500 transition-all duration-75"
                    style={{ width: `${Math.min(100, localVolume)}%` }}
                ></div>
            </div>
        </div>

        <div className="flex justify-center items-center gap-4 md:gap-8">
            <button 
                onClick={() => setIsMicOn(!isMicOn)}
                className={`p-5 rounded-full transition-all duration-200 flex items-center justify-center relative group ${
                    isMicOn 
                    ? 'bg-slate-800 text-white hover:bg-slate-700' 
                    : 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500/20'
                }`}
            >
                {isMicOn ? <Mic size={28} /> : <MicOff size={28} />}
                {/* Ring animation when speaking */}
                {isMicOn && localVolume > 10 && (
                    <div className="absolute inset-0 rounded-full border-2 border-green-500/50 animate-ping"></div>
                )}
            </button>

            {isVideo && (
                <button 
                    onClick={() => setIsCamOn(!isCamOn)}
                    className={`p-5 rounded-full transition-all duration-200 ${
                        isCamOn 
                        ? 'bg-slate-800 text-white hover:bg-slate-700' 
                        : 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500/20'
                    }`}
                >
                    {isCamOn ? <Video size={28} /> : <VideoOff size={28} />}
                </button>
            )}

            <button 
                onClick={onEndCall}
                className="p-5 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/30 transform hover:scale-110 transition-all"
            >
                <PhoneOff size={32} fill="currentColor" />
            </button>
        </div>
      </div>
    </div>
  );
};

export default LiveCall;