import { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, getDocs, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { useAuth } from '../AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Hash, Users, Lock, ChevronLeft, Search, Plus, X, Camera, Settings, Image as ImageIcon } from 'lucide-react';

export default function ChatRooms() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<any[]>([]);
  const [activeRoom, setActiveRoom] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  
  // Group creation modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupType, setNewGroupType] = useState('public');
  const [newGroupPhoto, setNewGroupPhoto] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const groupPhotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load public rooms initially
    const q = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRooms(roomData.filter((r: any) => r.type === 'public')); // Filter public for now
    }, (error) => {
      console.error("Error fetching rooms: ", error);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!activeRoom) return;
    
    // Assume user is inherently part of public room or we don't strictly enforce join in client just rules
    const q = query(
      collection(db, `rooms/${activeRoom.id}/messages`), 
      orderBy('createdAt', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => unsubscribe();
  }, [activeRoom]);

  const filteredRooms = rooms.filter(r => r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.description?.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !user) return;
    try {
      const roomData: any = {
        name: newGroupName,
        description: newGroupDesc,
        type: newGroupType,
        createdAt: Date.now(),
        ownerId: user.uid,
      };
      if (newGroupPhoto) roomData.photoURL = newGroupPhoto;
      
      const docRef = await addDoc(collection(db, 'rooms'), roomData);
      setActiveRoom({ id: docRef.id, ...roomData });
      setIsCreateModalOpen(false);
      setNewGroupName('');
      setNewGroupDesc('');
      setNewGroupPhoto(null);
    } catch (error) {
      console.error("Error creating room: ", error);
      alert('Failed to create room.');
    }
  };

  const handleGroupPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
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
        setNewGroupPhoto(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeRoom || !user) return;

    try {
      await addDoc(collection(db, `rooms/${activeRoom.id}/messages`), {
        text: newMessage,
        senderId: user.uid,
        senderName: user.displayName || 'Student',
        senderAvatar: user.photoURL || null,
        createdAt: Date.now()
      });
      setNewMessage('');
    } catch (error) {
      console.error("Error sending message: ", error);
    }
  };

  return (
    <div className="flex h-screen bg-transparent text-slate-800 pb-20 md:pb-0">
      {/* Rooms Sidebar */}
      <div className={`${activeRoom ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 border-r border-slate-100 bg-slate-50/80`}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight text-slate-800">Study Groups</h2>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="p-2.5 bg-indigo-600 shadow-sm text-white rounded-xl hover:bg-indigo-700 transition-colors"
          >
            <Plus size={18} />
          </button>
        </div>
        
        <div className="p-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search groups..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm font-medium focus:border-indigo-400 focus:outline-none"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredRooms.map(room => (
            <motion.div
              whileHover={{ x: 4 }}
              key={room.id}
              onClick={() => setActiveRoom(room)}
              className={`p-3 rounded-2xl cursor-pointer flex items-center gap-3 transition-colors ${activeRoom?.id === room.id ? 'bg-white shadow-sm border border-slate-100' : 'bg-transparent border border-transparent hover:bg-white/50'}`}
            >
              <div className={`w-12 h-12 rounded-2xl shadow-sm flex items-center justify-center shrink-0 overflow-hidden ${activeRoom?.id === room.id ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400'}`}>
                {room.photoURL ? <img src={room.photoURL} alt={room.name} className="w-full h-full object-cover" /> : (room.type === 'public' ? <Hash size={18} /> : <Lock size={18} />)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className={`font-bold truncate ${activeRoom?.id === room.id ? 'text-indigo-600' : 'text-slate-700'}`}>{room.name}</h3>
                <p className="text-xs text-slate-500 truncate font-medium">{room.description}</p>
              </div>
            </motion.div>
          ))}
          {filteredRooms.length === 0 && (
             <div className="text-center p-6 text-slate-500 text-sm font-medium">No groups found.</div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      {activeRoom ? (
        <div className="flex-1 flex flex-col min-w-0 relative h-screen">
          {/* Top Bar */}
          <div className="h-[60px] md:h-16 px-4 border-b border-slate-100 flex items-center gap-4 bg-white/80 backdrop-blur-md sticky top-0 z-10 shrink-0">
            <button className="md:hidden text-slate-500 p-2" onClick={() => setActiveRoom(null)}>
              <ChevronLeft size={24} />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 shadow-md flex items-center justify-center text-white overflow-hidden">
                 {activeRoom.photoURL ? <img src={activeRoom.photoURL} className="w-full h-full object-cover"/> : <Hash size={20} />}
              </div>
              <div>
                <h2 className="font-bold text-slate-800">{activeRoom.name}</h2>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span> Live
                </div>
              </div>
            </div>
            <div className="ml-auto text-slate-400 flex items-center gap-2">
               <button className="p-2 hover:bg-slate-100 rounded-full transition-colors"><Settings size={20} /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-[140px] md:pb-24">
            {messages.map((msg: any) => {
              const isMine = msg.senderId === user?.uid;
              return (
                <div key={msg.id} className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                  {!isMine && (
                    <div className="w-8 h-8 rounded-full bg-indigo-100 shrink-0 flex items-center justify-center overflow-hidden mb-1">
                      {msg.senderAvatar ? <img src={msg.senderAvatar} className="w-full h-full object-cover" /> : <span className="text-xs font-bold text-indigo-700">{msg.senderName?.charAt(0) || 'S'}</span>}
                    </div>
                  )}
                  <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} max-w-[75%]`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#4f46e5] opacity-50 ml-1">{isMine ? 'You' : msg.senderName}</span>
                      {user?.email === 'valerystar64@gmail.com' && (
                         <button onClick={() => deleteDoc(doc(db, `rooms/${activeRoom.id}/messages`, msg.id))} className="text-[9px] text-[#FF2D55] font-bold uppercase hover:opacity-100 opacity-50 flex items-center gap-1">Remove</button>
                      )}
                    </div>
                    <div className={`px-4 py-3 shadow-sm ${isMine ? (user?.email === 'valerystar64@gmail.com' ? 'bg-gradient-to-r from-[#FF2D55] to-[#FF823A] text-white rounded-3xl rounded-tr-sm' : 'bg-indigo-600 text-white rounded-3xl rounded-tr-sm') : 'bg-white text-slate-700 rounded-3xl rounded-tl-sm border border-slate-100'}`}>
                      <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} className="h-4" />
          </div>

          <div className="fixed md:absolute bottom-[60px] md:bottom-0 left-0 md:left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-slate-100 z-20">
            <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Message group..."
                className="flex-1 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-400 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all shadow-inner"
              />
              <button 
                type="submit" 
                disabled={!newMessage.trim()}
                className={`${user?.email === 'valerystar64@gmail.com' ? 'bg-[#FF2D55] hover:bg-rose-600 ring-rose-300' : 'bg-indigo-600 hover:bg-indigo-500 ring-indigo-300'} text-white p-3 rounded-2xl disabled:opacity-50 transition-colors shadow-md shrink-0 focus:ring-2`}
              >
                <Send size={20} />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 flex-col items-center justify-center text-slate-500 text-center px-4">
          <div className="w-20 h-20 bg-white border border-slate-100 shadow-md rounded-3xl flex items-center justify-center text-indigo-300 mb-6 drop-shadow-xl">
             <Hash size={40} />
          </div>
          <h2 className="text-3xl font-bold text-slate-800 mb-3 tracking-tight">Select a Study Group</h2>
          <p className="max-w-md mx-auto leading-relaxed font-medium">Join a public room to collaborate with other students, or create your own group for private study sessions.</p>
        </div>
      )}

      {/* Create Group Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 flex flex-col"
            >
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h2 className="text-lg font-bold text-slate-800">Create Study Group</h2>
                <button onClick={() => setIsCreateModalOpen(false)} className="p-1.5 bg-white border border-slate-200 text-slate-400 hover:text-slate-700 rounded-full shadow-sm"><X size={18} /></button>
              </div>
              
              <form onSubmit={handleCreateGroup} className="p-6 flex flex-col gap-4">
                <div className="flex flex-col items-center mb-2">
                  <div 
                    onClick={() => groupPhotoInputRef.current?.click()}
                    className="w-24 h-24 rounded-3xl bg-slate-100 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 hover:bg-slate-200 cursor-pointer overflow-hidden relative group transition-colors"
                  >
                    {newGroupPhoto ? (
                      <>
                        <img src={newGroupPhoto} alt="Group" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="text-white" size={24} />
                        </div>
                      </>
                    ) : (
                      <>
                        <ImageIcon size={24} className="mb-1" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Upload Photo</span>
                      </>
                    )}
                  </div>
                  <input type="file" ref={groupPhotoInputRef} className="hidden" accept="image/*" onChange={handleGroupPhotoUpload} />
                </div>
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-1.5 flex items-center gap-1.5"><Hash size={14}/> Group Name</label>
                  <input 
                    type="text" required value={newGroupName} onChange={e => setNewGroupName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-400 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 outline-none transition-all"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-1.5">Description (Optional)</label>
                  <textarea 
                    value={newGroupDesc} onChange={e => setNewGroupDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-400 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 outline-none transition-all resize-none h-20"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-1.5">Privacy</label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setNewGroupType('public')} className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-bold flex flex-col items-center justify-center border transition-all ${newGroupType === 'public' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                      <Users size={18} className="mb-1" /> Public
                    </button>
                    <button type="button" onClick={() => setNewGroupType('group')} className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-bold flex flex-col items-center justify-center border transition-all ${newGroupType === 'group' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                      <Lock size={18} className="mb-1" /> Private
                    </button>
                  </div>
                </div>
                
                <button type="submit" disabled={!newGroupName.trim()} className="mt-2 w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition-colors">
                  Create Group
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
