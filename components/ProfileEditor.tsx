import React, { useState, useEffect, useRef } from 'react';
import { UserProfile } from '../types';
import { Save, X, User, Mail, BookOpen, Flag, RefreshCw, Camera, Upload, Trash2 } from 'lucide-react';
import { getAvatarUrl } from '../utils/avatar';

interface ProfileEditorProps {
  user: UserProfile;
  onSave: (updatedUser: UserProfile) => void;
  onCancel: () => void;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({ user, onSave, onCancel }) => {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [proficiency, setProficiency] = useState(user.proficiency);
  const [gender, setGender] = useState(user.gender || 'Prefer not to say');
  const [nativeLanguage, setNativeLanguage] = useState(user.nativeLanguage || '');
  const [nationality, setNationality] = useState(user.nationality || '');
  
  const [avatarUrl, setAvatarUrl] = useState(user.avatar);
  const [customSeed, setCustomSeed] = useState<string>(''); // For randomizing dicebear
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial load logic
  useEffect(() => {
    // If the existing avatar is NOT a DiceBear URL (i.e. it's a base64 upload), preserve it.
    // Otherwise, we let the generator logic take over.
    if (!user.avatar.includes('api.dicebear.com')) {
        setAvatarUrl(user.avatar);
    }
  }, []);

  // Effect: Update avatar ONLY if it's a generated one and we change Name/Gender
  // We skip this if the user has uploaded a custom image (base64)
  useEffect(() => {
    if (avatarUrl.includes('api.dicebear.com')) {
        // Use customSeed if available, otherwise fallback to name
        const seed = customSeed || name;
        const url = getAvatarUrl(name, gender, seed);
        setAvatarUrl(url);
    }
  }, [name, gender, customSeed]);
  
  const handleRandomizeAvatar = () => {
    // Generate a random string as seed
    const newSeed = Math.random().toString(36).substring(7);
    setCustomSeed(newSeed);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
            // Resize image to avoid localStorage quota limits (max 5MB usually)
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const maxWidth = 256; // Small profile pic size
            const maxHeight = 256;
            
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > maxWidth) {
                    height *= maxWidth / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width *= maxHeight / height;
                    height = maxHeight;
                }
            }

            canvas.width = width;
            canvas.height = height;
            ctx?.drawImage(img, 0, 0, width, height);
            
            // Compress to JPEG 0.7 quality
            const optimizedBase64 = canvas.toDataURL('image/jpeg', 0.7);
            setAvatarUrl(optimizedBase64);
            // Clear custom seed so we don't revert to generated one
            setCustomSeed('');
        };
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomImage = () => {
      setCustomSeed(''); // Reset seed
      // Reset to generated version
      const url = getAvatarUrl(name, gender, name);
      setAvatarUrl(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedUser: UserProfile = {
        ...user,
        name,
        bio,
        proficiency,
        nativeLanguage,
        nationality,
        gender,
        avatar: avatarUrl
    };
    onSave(updatedUser);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-700 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-800 sticky top-0 z-10">
          <h2 className="text-xl font-bold text-white">Edit Profile</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Avatar Section */}
          <div className="flex flex-col items-center mb-2">
            <div className="relative group">
                <img 
                  src={avatarUrl} 
                  alt="Avatar" 
                  className="w-32 h-32 rounded-full border-4 border-slate-700 bg-slate-600 object-cover shadow-lg" 
                />
                
                {/* Hover Overlay for Quick Upload */}
                <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                    <Camera className="text-white" size={32} />
                </button>
            </div>

            <div className="flex items-center gap-3 mt-4">
                <button
                    type="button"
                    onClick={handleRandomizeAvatar}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-indigo-600 text-xs font-medium text-white rounded-lg transition-colors border border-slate-600"
                    title="Generate random style"
                >
                    <RefreshCw size={14} /> Randomize
                </button>

                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="image/*" 
                    className="hidden" 
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-indigo-600 text-xs font-medium text-white rounded-lg transition-colors border border-slate-600"
                >
                    <Upload size={14} /> Upload Photo
                </button>

                {!avatarUrl.includes('api.dicebear.com') && (
                     <button
                        type="button"
                        onClick={handleRemoveCustomImage}
                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20"
                        title="Remove photo"
                    >
                        <Trash2 size={14} />
                    </button>
                )}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Display Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 text-slate-500" size={18} />
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-600 rounded-lg py-2.5 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Gender</label>
              <div className="flex gap-2">
                {(['Male', 'Female', 'Prefer not to say'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGender(opt)}
                    className={`flex-1 py-2 rounded-lg text-xs sm:text-sm border transition-all ${
                      gender === opt 
                        ? 'bg-indigo-600 border-indigo-500 text-white' 
                        : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {opt === 'Prefer not to say' ? 'Other' : opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Short Bio</label>
                <textarea 
                    value={bio} 
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-900/50 border border-slate-600 rounded-lg py-2.5 px-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Nationality</label>
                    <div className="relative">
                        <Flag className="absolute left-3 top-3 text-slate-500" size={18} />
                        <input 
                        type="text" 
                        value={nationality} 
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-600 rounded-lg py-2.5 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                        />
                    </div>
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Native Language</label>
                    <div className="relative">
                        <BookOpen className="absolute left-3 top-3 text-slate-500" size={18} />
                        <input 
                        type="text" 
                        value={nativeLanguage} 
                        onChange={(e) => setNativeLanguage(e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-600 rounded-lg py-2.5 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                        />
                    </div>
                 </div>
            </div>
            
             <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">English Level</label>
                <select 
                    value={proficiency}
                    onChange={(e) => setProficiency(e.target.value as any)}
                    className="w-full bg-slate-900/50 border border-slate-600 rounded-lg py-2.5 px-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none appearance-none"
                >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                </select>
             </div>
          </div>

          <div className="pt-4 flex gap-3">
             <button 
                type="button" 
                onClick={onCancel}
                className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition-colors"
             >
                Cancel
             </button>
             <button 
                type="submit"
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-colors"
             >
                <Save size={18} /> Save Profile
             </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileEditor;