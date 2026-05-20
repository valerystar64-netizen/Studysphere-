import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, doc, getDoc, getDocs, deleteDoc, increment, limit, where } from 'firebase/firestore';
import { useAuth } from '../AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { PlaySquare, Heart, MessageCircle, Bookmark, Share2, MoreVertical, X, Upload, Search, Compass, Clock, Map, TrendingUp, Sparkles, Play } from 'lucide-react';

export default function VideoFeed() {
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('feed'); // 'feed', 'discover'
  const [searchQuery, setSearchQuery] = useState('');
  
  // Upload State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadUrl, setUploadUrl] = useState('');
  const [uploadCategory, setUploadCategory] = useState('');
  const [uploadTags, setUploadTags] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.email === 'valerystar64@gmail.com') {
        setIsAdmin(true);
      }
      getDoc(doc(db, 'users', user.uid)).then(docSnap => {
        if (docSnap.exists() && (docSnap.data().role === 'admin' || user.email === 'valerystar64@gmail.com')) {
          setIsAdmin(true);
        }
      });
    }

    const q = query(collection(db, 'videos'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setVideos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [user]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (!uploadUrl && !uploadFile)) return;
    setUploading(true);
    
    try {
      let finalUrl = uploadUrl;
      // Handle local file upload
      if (uploadFile) {
        const formData = new FormData();
        formData.append('file', uploadFile);
        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.url) finalUrl = data.url;
      }
      
      const tags = uploadTags.split(',').map(t => t.trim()).filter(Boolean);
      await addDoc(collection(db, 'videos'), {
        title: uploadTitle,
        description: uploadDesc,
        videoUrl: finalUrl,
        category: uploadCategory,
        tags,
        ownerId: user.uid,
        likesCount: 0,
        viewsCount: 0,
        createdAt: Date.now()
      });
      
      setIsUploadOpen(false);
      setUploadTitle(''); setUploadDesc(''); setUploadUrl(''); setUploadCategory(''); setUploadTags(''); setUploadFile(null);
    } catch (e) {
      console.error(e);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const filteredVideos = videos.filter(v => 
    v.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (v.category && v.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (v.tags && v.tags.some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  return (
    <div className="flex h-screen bg-black text-white relative">
      {/* Top Navbar */}
      <div className="absolute top-0 left-0 right-0 z-10 flex justify-center items-center p-4 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex gap-6 items-center">
          <button 
            onClick={() => setActiveTab('feed')} 
            className={`font-semibold tracking-wide transition-colors ${activeTab === 'feed' ? 'text-white' : 'text-white/60 hover:text-white/80'}`}
          >
            For You
          </button>
          <button 
            onClick={() => setActiveTab('discover')} 
            className={`font-semibold tracking-wide transition-colors ${activeTab === 'discover' ? 'text-white' : 'text-white/60 hover:text-white/80'}`}
          >
            Discover
          </button>
        </div>
        
        {isAdmin && (
          <button onClick={() => setIsUploadOpen(true)} className="absolute right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-colors">
            <Upload size={20} className="text-white" />
          </button>
        )}
      </div>

      {activeTab === 'feed' ? (
        <div className="flex-1 overflow-y-scroll snap-y snap-mandatory h-full hide-scrollbar">
          {videos.length === 0 ? (
            <div className="h-full flex items-center justify-center text-white/50">No educational videos yet.</div>
          ) : (
            videos.map((video) => (
              <VideoPlayer key={video.id} video={video} user={user} isAdmin={isAdmin} />
            ))
          )}
        </div>
      ) : (
        <DiscoverView videos={filteredVideos} searchQuery={searchQuery} setSearchQuery={setSearchQuery} setActiveTab={setActiveTab} />
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {isUploadOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-800 overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                <h2 className="text-lg font-bold text-white">Upload Lesson</h2>
                <button onClick={() => setIsUploadOpen(false)} className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-full transition-colors"><X size={18} /></button>
              </div>
              <form onSubmit={handleUpload} className="p-6 flex flex-col gap-4 overflow-y-auto max-h-[70vh]">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-1.5">Video Title</label>
                  <input type="text" required value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} className="w-full bg-slate-800 border border-slate-700 focus:border-[#FF2D55] text-white rounded-xl px-4 py-2.5 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-1.5">Description</label>
                  <textarea required value={uploadDesc} onChange={e => setUploadDesc(e.target.value)} className="w-full bg-slate-800 border border-slate-700 focus:border-[#FF2D55] text-white rounded-xl px-4 py-2.5 outline-none resize-none h-24" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-1.5">Video File</label>
                  <input type="file" accept="video/*" onChange={e => setUploadFile(e.target.files?.[0] || null)} className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[#FF2D55]/10 file:text-[#FF2D55] hover:file:bg-[#FF2D55]/20 cursor-pointer" />
                </div>
                <div className="text-center text-slate-500 text-xs">OR</div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-1.5">External Video URL</label>
                  <input type="text" value={uploadUrl} onChange={e => setUploadUrl(e.target.value)} className="w-full bg-slate-800 border border-slate-700 focus:border-[#FF2D55] text-white rounded-xl px-4 py-2.5 outline-none" placeholder="e.g., https://example.com/video.mp4" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-1.5">Category</label>
                    <input type="text" value={uploadCategory} onChange={e => setUploadCategory(e.target.value)} className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-2.5 outline-none" placeholder="Biology" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-1.5">Tags</label>
                    <input type="text" value={uploadTags} onChange={e => setUploadTags(e.target.value)} className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-2.5 outline-none" placeholder="cells, DNA (comma separated)" />
                  </div>
                </div>
                <button type="submit" disabled={uploading} className="mt-4 w-full py-3 bg-[#FF2D55] hover:bg-rose-600 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition-colors">
                  {uploading ? 'Uploading...' : 'Publish Lesson'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VideoPlayer({ video, user, isAdmin }: { video: any, user: any, isAdmin: boolean }) {
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likesCount, setLikesCount] = useState(video.likesCount || 0);

  // AI State
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | false>(false);
  const [aiContent, setAiContent] = useState('');
  const [aiQuiz, setAiQuiz] = useState<any[] | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const total = videoRef.current.duration;
      setProgress((current / total) * 100 || 0);
    }
  };

  const handleAISummary = async () => {
    setAiLoading('summary');
    setAiQuiz(null);
    setAiContent('');
    try {
       const res = await fetch('/api/ai/chat', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ prompt: `Please summarize this educational lesson briefly: Title: ${video.title}, Description: ${video.description}, Tags: ${video.tags?.join(', ')}` })
       });
       const data = await res.json();
       setAiContent(data.result);
    } catch(e) {
       setAiContent('Failed to generate summary.');
    } finally {
       setAiLoading(false);
    }
  };

  const handleAIQuiz = async () => {
    setAiLoading('quiz');
    setAiContent('');
    setAiQuiz(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    try {
       const res = await fetch('/api/ai/quiz', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ title: video.title, description: video.description, tags: video.tags?.join(', ') })
       });
       const data = await res.json();
       if (data.quiz) {
         setAiQuiz(data.quiz);
       } else {
         setAiContent('Failed to generate quiz.');
       }
    } catch(e) {
       setAiContent('Failed to generate quiz.');
    } finally {
       setAiLoading(false);
    }
  };

  // Generic intersection observer to autoplay when in view
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          videoRef.current?.play().catch(() => {});
          setPlaying(true);
          // Increment view
          updateDoc(doc(db, 'videos', video.id), { viewsCount: increment(1) }).catch(()=>{});
        } else {
          videoRef.current?.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.6 }
    );
    if (videoRef.current) observer.observe(videoRef.current);
    return () => observer.disconnect();
  }, [video.id]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (playing) {
        videoRef.current.pause();
        setPlaying(false);
      } else {
        videoRef.current.play();
        setPlaying(true);
      }
    }
  };

  const handleLike = async () => {
    if(!user) return;
    const newVal = !liked;
    setLiked(newVal);
    setLikesCount(p => newVal ? p + 1 : Math.max(0, p - 1));
    await updateDoc(doc(db, 'videos', video.id), { likesCount: increment(newVal ? 1 : -1) });
  };

  const handleSave = async () => {
    if(!user) return;
    setSaved(!saved);
    if(!saved) {
      await addDoc(collection(db, 'users', user.uid, 'savedVideos'), {
        videoId: video.id,
        savedAt: Date.now()
      });
    }
    // Delete save normally handled via query, simple toggle for now
  };

  return (
    <div className="w-full h-full snap-start snap-always relative bg-black flex items-center justify-center">
      <video 
        ref={videoRef}
        src={video.videoUrl} 
        className="w-full h-full object-cover md:object-contain" // Full cover on mobile, contain on desktop
        loop
        playsInline
        onClick={togglePlay}
        onTimeUpdate={handleTimeUpdate}
      />
      
      {/* Play/Pause Overlay Indicator */}
      <AnimatePresence>
      {!playing && (
        <motion.div 
           initial={{ opacity: 0, scale: 0.8 }} 
           animate={{ opacity: 1, scale: 1 }} 
           exit={{ opacity: 0, scale: 0.8 }} 
           transition={{ duration: 0.2 }}
           className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/30 z-10"
        >
          <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.1)]">
            <Play size={44} className="text-white ml-2 opacity-90 drop-shadow-md fill-white" />
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Video Details */}
      <div className="absolute bottom-0 left-0 right-16 p-4 pt-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none pb-20 md:pb-8 z-10">
        <h3 className="text-white font-bold text-lg mb-1">{video.title}</h3>
        <p className="text-white/80 text-sm mb-2 line-clamp-2 md:line-clamp-none">{video.description}</p>
        <div className="flex flex-wrap gap-2">
          {video.category && <span className="px-2 py-1 bg-white/20 backdrop-blur-md rounded-md text-[10px] font-bold text-white uppercase tracking-widest">{video.category}</span>}
          {video.tags?.map((tag: string, i: number) => (
             <span key={i} className="px-2 py-1 bg-black/40 backdrop-blur-md rounded-md text-[10px] font-bold text-white uppercase tracking-widest pointer-events-auto cursor-pointer hover:bg-white/30 transition-colors">#{tag}</span>
          ))}
        </div>
      </div>

      {/* Interactive Sidebar */}
      <div className="absolute right-2 bottom-20 md:bottom-6 flex flex-col gap-6 items-center">
        <div className="flex flex-col items-center gap-1 group">
          <button onClick={handleLike} className="w-12 h-12 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/60 transition-all active:scale-95">
             <Heart size={24} className={liked ? 'fill-[#FF2D55] text-[#FF2D55]' : 'text-white group-hover:text-[#FF2D55]'} />
          </button>
          <span className="text-xs font-bold text-white drop-shadow-md">{likesCount}</span>
        </div>

        <div className="flex flex-col items-center gap-1 group">
          <button className="w-12 h-12 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/60 transition-all active:scale-95">
             <MessageCircle size={24} className="text-white group-hover:text-white" />
          </button>
          <span className="text-xs font-bold text-white drop-shadow-md">0</span>
        </div>

        <div className="flex flex-col items-center gap-1 group">
          <button onClick={handleSave} className="w-12 h-12 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/60 transition-all active:scale-95">
             <Bookmark size={24} className={saved ? 'fill-[#3092FF] text-[#3092FF]' : 'text-white group-hover:text-[#3092FF]'} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1 group">
          <button className="w-12 h-12 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/60 transition-all active:scale-95">
             <Share2 size={24} className="text-white" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1 group mt-2">
          <button onClick={() => setShowAI(true)} className="w-12 h-12 bg-gradient-to-tr from-[#A55EFE] to-[#3092FF] rounded-full flex items-center justify-center shadow-lg shadow-purple-500/30 hover:scale-105 transition-all active:scale-95">
             <Sparkles size={24} className="text-white" />
          </button>
          <span className="text-[10px] font-bold tracking-widest uppercase text-white drop-shadow-md">AI Tutor</span>
        </div>

        <div className="flex flex-col items-center gap-1 group">
          <button onClick={() => {
            const blob = new Blob([video.description || 'Notes unavailable for this lesson.'], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${video.title || 'lesson'}-notes.txt`;
            a.click();
            URL.revokeObjectURL(url);
          }} className="w-12 h-12 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/60 transition-all active:scale-95">
             <Bookmark size={20} className="text-white bg-slate-100/20 p-1 rounded-sm" />
          </button>
          <span className="text-[10px] font-bold tracking-widest uppercase text-white drop-shadow-md">Notes</span>
        </div>
        
        {isAdmin && (
           <div className="flex flex-col items-center gap-1 mt-4">
             <button onClick={() => deleteDoc(doc(db, 'videos', video.id))} className="w-8 h-8 bg-rose-500/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-rose-600 transition-all active:scale-95">
               <X size={16} className="text-white" />
             </button>
           </div>
        )}
      </div>

      <AnimatePresence>
        {showAI && (
           <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }} className="absolute bottom-0 left-0 right-0 bg-slate-900 rounded-t-3xl z-40 max-h-[70vh] flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
             <div className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
               <h3 className="text-lg font-bold text-white flex items-center gap-2"><Sparkles size={20} className="text-[#A55EFE]" /> AI Lesson Assistant</h3>
               <button onClick={() => setShowAI(false)} className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors"><X size={16} /></button>
             </div>
             <div className="p-4 md:p-6 overflow-y-auto flex-1 hide-scrollbar">
                <div className="flex gap-2 mb-6">
                   <button onClick={handleAISummary} disabled={!!aiLoading} className="flex-1 bg-[#A55EFE]/10 text-[#A55EFE] border border-[#A55EFE]/20 hover:bg-[#A55EFE]/20 py-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2">
                      {aiLoading === 'summary' ? <span className="animate-pulse">Analyzing...</span> : 'Summarize Lesson'}
                   </button>
                   <button onClick={handleAIQuiz} disabled={!!aiLoading} className="flex-1 bg-[#3092FF]/10 text-[#3092FF] border border-[#3092FF]/20 hover:bg-[#3092FF]/20 py-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2">
                      {aiLoading === 'quiz' ? <span className="animate-pulse">Generating...</span> : 'Generate Quiz'}
                   </button>
                </div>

                {aiContent && (
                   <div className="bg-slate-800 rounded-2xl p-5 mb-4">
                      <div className="text-sm prose prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: aiContent.replace(/\n/g, '<br/>') }} />
                   </div>
                )}

                {aiQuiz && (
                   <div className="bg-slate-800 rounded-2xl p-5 mb-4 flex flex-col gap-6">
                      {aiQuiz.map((q, qIndex) => (
                         <div key={qIndex} className="flex flex-col gap-3">
                            <h4 className="font-bold text-white text-sm">
                              {qIndex + 1}. {q.question}
                            </h4>
                            <div className="flex flex-col gap-2">
                               {q.options.map((opt: string, optIndex: number) => {
                                 const isSelected = quizAnswers[qIndex] === optIndex;
                                 const isCorrect = optIndex === q.correctIndex;
                                 
                                 let btnStyle = "bg-slate-700/50 hover:bg-slate-700 text-slate-300";
                                 if (isSelected) btnStyle = "bg-[#3092FF]/20 border border-[#3092FF]/50 text-[#3092FF]";
                                 if (quizSubmitted) {
                                   if (isCorrect) btnStyle = "bg-emerald-500/20 border border-emerald-500/50 text-emerald-400";
                                   else if (isSelected && !isCorrect) btnStyle = "bg-rose-500/20 border border-rose-500/50 text-rose-400";
                                   else btnStyle = "bg-slate-800 text-slate-500 opacity-50";
                                 }
                                 
                                 return (
                                   <button 
                                     key={optIndex}
                                     onClick={() => !quizSubmitted && setQuizAnswers(p => ({ ...p, [qIndex]: optIndex }))}
                                     disabled={quizSubmitted}
                                     className={`text-left px-4 py-3 rounded-xl text-sm transition-all ${btnStyle}`}
                                   >
                                      {opt}
                                   </button>
                                 );
                               })}
                            </div>
                         </div>
                      ))}
                      
                      {!quizSubmitted ? (
                         <button 
                           onClick={() => setQuizSubmitted(true)}
                           disabled={Object.keys(quizAnswers).length < aiQuiz.length}
                           className="bg-[#3092FF] text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-500/30 disabled:opacity-50 mt-2"
                         >
                           Submit Answers
                         </button>
                      ) : (
                         <div className="text-center p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                            <p className="text-emerald-400 font-bold text-lg mb-1">
                              You scored {Object.entries(quizAnswers).filter(([qIndex, aIndex]) => aiQuiz[parseInt(qIndex)].correctIndex === aIndex).length} out of {aiQuiz.length}!
                            </p>
                            <p className="text-emerald-500/80 text-sm">Great job checking your knowledge.</p>
                         </div>
                      )}
                   </div>
                )}
             </div>
           </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Bar */}
      <div className="absolute bottom-16 md:bottom-0 left-0 right-0 h-1 md:h-1.5 bg-white/20 z-20 overflow-hidden pointer-events-none">
        <div className="h-full bg-[#FF2D55] transition-all duration-100 ease-linear rounded-r-full" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function DiscoverView({ videos, searchQuery, setSearchQuery, setActiveTab }: { videos: any[], searchQuery: string, setSearchQuery: (s:string)=>void, setActiveTab: (t:string) => void }) {
  return (
    <div className="flex-1 bg-[#F8F9FC] text-slate-800 overflow-y-auto pt-20 pb-24 md:pb-6 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="relative mb-8">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search subjects, topics, or lessons..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-white shadow-lg shadow-slate-200/50 border-0 rounded-2xl pl-12 pr-4 py-4 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-[#FF2D55] outline-none"
          />
        </div>

        <div className="flex flex-col gap-10">
          {/* Trending Section */}
          <section>
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2 mb-4">
               <TrendingUp className="text-[#FF823A]" /> Trending Learning
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {videos.slice(0, 4).map(v => (
                 <DiscoverCard key={v.id} video={v} onClick={() => setActiveTab('feed')} />
               ))}
            </div>
          </section>

          {/* Continue Watching */}
          <section>
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2 mb-4">
               <Clock className="text-[#3092FF]" /> Continue Watching
            </h2>
            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/50 flex flex-col md:flex-row gap-6 items-center">
               <div className="w-full md:w-48 h-32 bg-slate-900 rounded-2xl shrink-0 overflow-hidden relative group cursor-pointer">
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
                     <PlaySquare className="text-white opacity-80" size={32} />
                  </div>
                  <div className="absolute bottom-0 left-0 h-1 bg-[#FF2D55] w-[60%]"></div>
               </div>
               <div className="flex-1">
                 <h3 className="text-lg font-bold mb-2">Cellular Respiration Simplified</h3>
                 <p className="text-sm text-slate-500 font-medium mb-4">Advanced Biology • Chapter 4</p>
                 <button className="bg-[#FF2D55] text-white px-6 py-2 rounded-full font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-rose-500/30">Resume Lesson</button>
               </div>
            </div>
          </section>

          {/* Categories */}
          <section>
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2 mb-4">
               <Compass className="text-[#A55EFE]" /> Explore Subjects
            </h2>
            <div className="flex flex-wrap gap-3">
               {['Mathematics', 'Physics', 'Biology', 'Chemistry', 'History', 'Computer Science'].map(c => (
                 <button key={c} className="px-5 py-3 bg-white border border-slate-100 shadow-sm rounded-xl font-bold text-slate-700 hover:border-[#FF2D55] hover:text-[#FF2D55] transition-colors">{c}</button>
               ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function DiscoverCard({ video, onClick }: { video: any, onClick: () => void }) {
  return (
    <div className="flex flex-col group cursor-pointer" onClick={onClick}>
      <div className="w-full aspect-[9/16] bg-slate-900 rounded-2xl overflow-hidden relative mb-2 shadow-md">
         {video.thumbnailUrl ? (
           <img src={video.thumbnailUrl} className="w-full h-full object-cover" />
         ) : (
           <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
              <PlaySquare size={32} className="text-white/20" />
           </div>
         )}
         <div className="absolute bottom-2 left-2 right-2 flex gap-1">
            <span className="px-2 py-1 bg-black/60 backdrop-blur-md rounded-md text-[9px] font-bold text-white uppercase tracking-widest leading-none flex items-center gap-1">
              <Heart size={10} className="text-[#FF2D55] fill-[#FF2D55]"/> {video.likesCount}
            </span>
         </div>
      </div>
      <h4 className="font-bold text-slate-800 text-sm line-clamp-2 leading-tight">{video.title}</h4>
      <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase mt-1">{video.category || 'General'}</p>
    </div>
  );
}
