export interface Persona {
  id: string;
  name: string;
  age: number;
  location: string;
  bio: string;
  avatar: string;
  voiceName: string;
  interests: string[];
  systemInstruction: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  bio: string;
  nationality: string;
  nativeLanguage: string;
  gender: 'Male' | 'Female' | 'Prefer not to say';
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced';
}

export type ViewState = 'auth' | 'home' | 'chat' | 'call' | 'profile';

export interface AppState {
  view: ViewState;
  user: UserProfile | null;
  selectedPersona: Persona | null;
  callType: 'audio' | 'video' | null;
}