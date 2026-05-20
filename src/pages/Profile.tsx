import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../AuthContext';
import { LogOut, GraduationCap, Award, MapPin, Layers, Edit2, Check, Camera, Image as ImageIcon } from 'lucide-react';
import { auth, signOut, db } from '../firebase';
import { collection, query, getDocs, orderBy, doc, getDoc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';

export default function Profile() {
  const { user, userRole } = useAuth();
  
  const [userData, setUserData] = useState<any>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editName, setEditName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [flashcardSets, setFlashcardSets] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSet, setSelectedSet] = useState<any>(null); // For viewing flashcards

  useEffect(() => {
    async function fetchUserData() {
      if (!user) return;
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserData(data);
          setEditBio(data.bio || '');
          setEditName(user.displayName || '');
        }
      } catch (err) {
        console.error('Error fetching user data', err);
      }
    }
    fetchUserData();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        bio: editBio,
        name: editName
      });
      await updateProfile(user, { displayName: editName });
      setUserData({ ...userData, bio: editBio, name: editName });
      setEditingProfile(false);
    } catch (err) {
      console.error('Error updating profile', err);
      alert('Failed to update profile.');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 256;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        
        try {
          await updateProfile(user, { photoURL: dataUrl });
          await updateDoc(doc(db, 'users', user.uid), { avatar: dataUrl });
          alert('Profile picture updated successfully!');
          // Quick hack to force a re-render of images showing the current user
          window.location.reload(); 
        } catch (err) {
          console.error("Error setting avatar", err);
          alert('Failed to update avatar.');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      try {
        const qCards = query(
          collection(db, 'users', user.uid, 'flashcardSets'),
          orderBy('createdAt', 'desc')
        );
        const cardSnapshot = await getDocs(qCards);
        setFlashcardSets(cardSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        const qBooks = query(
          collection(db, 'users', user.uid, 'bookmarks'),
          orderBy('createdAt', 'desc')
        );
        const bookSnapshot = await getDocs(qBooks);
        setBookmarks(bookSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
      } catch (err) {
        console.error('Error fetching user collections:', err);
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, [user]);
  
  return (
    <div className="min-h-screen bg-transparent text-slate-800 pb-24 md:pb-0 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        <header className="flex justify-between items-center mb-8">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-800">Profile</h2>
          <button onClick={() => signOut(auth)} className="md:hidden p-2 bg-white border border-slate-200 rounded-xl text-red-500 hover:bg-slate-50 transition-colors shadow-sm">
            <LogOut size={20} />
          </button>
        </header>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`bg-white border p-6 md:p-8 rounded-[32px] shadow-sm text-center relative overflow-hidden ${user?.email === 'valerystar64@gmail.com' ? 'border-[#FF2D55] shadow-[#FF2D55]/20' : 'border-slate-100'}`}>
          <div className={`absolute top-0 left-0 w-full h-32 bg-gradient-to-r ${user?.email === 'valerystar64@gmail.com' ? 'from-[#FF2D55]/20 to-[#FF823A]/20' : 'from-indigo-50 to-cyan-50'}`}></div>
          
          <button 
            className="absolute top-4 right-4 z-20 p-2 bg-white/80 backdrop-blur-md rounded-full shadow-sm text-slate-500 hover:text-indigo-600 transition-colors"
            onClick={() => setEditingProfile(!editingProfile)}
          >
            {editingProfile ? <Check size={20} className="text-emerald-500" onClick={handleSaveProfile} /> : <Edit2 size={20} />}
          </button>
          
          <div className="relative z-10 flex flex-col items-center">
             <div className="w-24 h-24 rounded-full bg-slate-50 border-4 border-white overflow-hidden mb-4 shadow-md relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
               <div className="absolute inset-0 bg-slate-900/40 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity z-10 font-bold text-[10px] uppercase tracking-widest">
                  <Camera size={18} className="mb-1" />
                  Change
               </div>
               <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
               {user?.photoURL ? (
                 <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
               ) : (
                 <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-slate-400">
                    {user?.displayName?.charAt(0) || 'S'}
                 </div>
               )}
             </div>
             
             {editingProfile ? (
                <input 
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="text-2xl font-bold text-slate-800 text-center mb-1 border-b-2 border-indigo-200 focus:border-indigo-500 outline-none w-48 bg-transparent"
                />
             ) : (
                <h3 className="text-2xl font-bold text-slate-800">{user?.displayName || 'Student'}</h3>
             )}
             
             <p className="text-indigo-600 font-bold text-sm mt-1 mb-6 flex items-center gap-1">
               <GraduationCap size={16} /> Higher Secondary • Grade 11
             </p>

             <div className="flex flex-wrap justify-center gap-2 mb-6">
               <span className="px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-xs font-bold text-slate-500 flex items-center gap-1.5 shadow-sm">
                 <MapPin size={14} /> International High School
               </span>
               <span className={`px-3 py-1.5 border rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm ${user?.email === 'valerystar64@gmail.com' ? 'bg-[#FF2D55]/10 border-[#FF2D55]/20 text-[#FF2D55]' : 'bg-indigo-50 border-indigo-100 text-indigo-600'}`}>
                 <Award size={14} /> {user?.email === 'valerystar64@gmail.com' ? 'Super Admin' : (userRole === 'student' ? 'Student Member' : 'Admin')}
               </span>
             </div>

             {editingProfile ? (
                 <textarea 
                    value={editBio}
                    onChange={e => setEditBio(e.target.value)}
                    placeholder="Write a short bio about yourself..."
                    className="w-full max-w-sm text-sm text-center p-3 border border-slate-200 rounded-xl focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none resize-none mx-auto text-slate-600 font-medium h-24"
                 />
             ) : (
                 <p className="text-slate-500 text-sm max-w-sm mx-auto leading-relaxed font-medium">
                   {userData?.bio || "Passionate about learning. Exploring the universe through math and logic."}
                 </p>
             )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
           <h4 className="text-lg font-bold text-slate-800 mb-4 tracking-tight">Account Settings</h4>
           <div className="space-y-4">
             <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl shadow-sm">
               <div>
                 <p className="font-bold text-slate-700">Email Address</p>
                 <p className="text-sm font-medium text-slate-500">{user?.email}</p>
               </div>
               <span className="text-xs bg-indigo-50 border border-indigo-100 text-indigo-600 px-2.5 py-1 rounded-md font-bold uppercase tracking-widest shadow-sm">Verified</span>
             </div>
           </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
           <h4 className="text-lg font-bold text-slate-800 mb-4 tracking-tight flex items-center gap-2">
             <Layers size={20} className="text-indigo-600" /> My Flashcards
           </h4>
           
           {loading ? (
             <p className="text-sm text-slate-500 font-medium">Loading...</p>
           ) : flashcardSets.length === 0 ? (
             <div className="text-center p-6 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
               <p className="text-sm text-slate-500 font-medium">You haven't saved any flashcards yet. Generate some from the AI Assistant.</p>
             </div>
           ) : (
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {flashcardSets.map(set => (
                 <div key={set.id}
                   onClick={() => setSelectedSet(set)}
                   className="p-5 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
                 >
                   <h5 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{set.topic}</h5>
                   <p className="text-xs text-slate-500 font-medium mt-1">{set.cards?.length || 0} cards • {new Date(set.createdAt).toLocaleDateString()}</p>
                 </div>
               ))}
             </div>
           )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
           <h4 className="text-lg font-bold text-slate-800 mb-4 tracking-tight flex items-center gap-2">
             <Check size={20} className="text-emerald-600" /> Saved Explanations
           </h4>
           
           {loading ? (
             <p className="text-sm text-slate-500 font-medium">Loading...</p>
           ) : bookmarks.length === 0 ? (
             <div className="text-center p-6 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
               <p className="text-sm text-slate-500 font-medium">You haven't saved any AI explanations yet.</p>
             </div>
           ) : (
             <div className="space-y-3">
               {bookmarks.map(b => (
                 <div key={b.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
                   <h5 className="font-bold text-slate-800 mb-2">{b.title}</h5>
                   <p className="text-sm text-slate-600 font-medium line-clamp-3 leading-relaxed">{b.content}</p>
                 </div>
               ))}
             </div>
           )}
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedSet && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setSelectedSet(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100"
            >
              <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 tracking-tight">{selectedSet.topic}</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{selectedSet.cards?.length} Cards</p>
                </div>
                <button 
                  onClick={() => setSelectedSet(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 bg-white border border-slate-200 rounded-full hover:bg-slate-100 transition-colors shadow-sm"
                >
                  <LogOut size={20} className="rotate-180" />
                </button>
              </div>
              <div className="p-6 flex-1 overflow-y-auto space-y-4">
                {selectedSet.cards?.map((card: any, idx: number) => (
                  <div key={idx} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-indigo-600 rounded-l-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <p className="font-bold text-indigo-700 mb-2">{card.term}</p>
                    <p className="text-sm font-medium text-slate-600 leading-relaxed">{card.definition}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
