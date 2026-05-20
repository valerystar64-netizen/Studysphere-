import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Upload, Mic, Send, Image as ImageIcon, CheckCircle2, ChevronDown, Layers, X } from 'lucide-react';
import Markdown from 'react-markdown';
import { useAuth } from '../AuthContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function AIAssistant() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'assistant', text: string, imageUrl?: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [explainLike10, setExplainLike10] = useState(false);
  const [language, setLanguage] = useState<'en' | 'fr'>('en');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const [flashcardModalOpen, setFlashcardModalOpen] = useState(false);
  const [flashcards, setFlashcards] = useState<{term: string, definition: string}[]>([]);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [flashcardTopic, setFlashcardTopic] = useState('');
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSend = async () => {
    if (!prompt.trim() && !selectedImage) return;

    const userText = prompt.trim();
    const newUserMsg = { role: 'user' as const, text: userText, imageUrl: imagePreview || undefined };
    setMessages(prev => [...prev, newUserMsg]);
    setPrompt('');
    setSelectedImage(null);
    setImagePreview(null);
    setLoading(true);

    try {
      const formData = new FormData();
      if (userText) formData.append('prompt', userText);
      if (selectedImage) formData.append('image', selectedImage);
      formData.append('explainLikeI10', String(explainLike10));
      formData.append('language', language);
      
      const historyToSend = messages.map(m => ({ role: m.role, text: m.text })).slice(-10); // Keep last 10 messages for context
      formData.append('history', JSON.stringify(historyToSend));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Failed to generate response');
      const data = await res.json();
      
      setMessages(prev => [...prev, { role: 'assistant', text: data.result }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', text: "Sorry, I couldn't process that. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFlashcards = async (sourceText: string) => {
    setFlashcardModalOpen(true);
    setFlashcardsLoading(true);
    setFlashcards([]);
    setFlashcardTopic('Generated Flashcards');
    
    try {
      const res = await fetch('/api/ai/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: 'Study topic', sourceText }),
      });
      if (!res.ok) throw new Error('Failed to generate flashcards');
      const data = await res.json();
      setFlashcards(data.flashcards || []);
    } catch (err) {
      console.error(err);
      alert('Failed to generate flashcards.');
      setFlashcardModalOpen(false);
    } finally {
      setFlashcardsLoading(false);
    }
  };

  const handleSaveFlashcards = async () => {
    if (!user || flashcards.length === 0) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'flashcardSets'), {
        topic: flashcardTopic,
        cards: flashcards.map(c => ({ term: c.term, definition: c.definition })),
        createdAt: Date.now()
      });
      alert('Flashcards saved to your profile!');
      setFlashcardModalOpen(false);
    } catch (err) {
      console.error('Error saving flashcards:', err);
      alert('Failed to save flashcards. Please check permissions.');
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-slate-800 pb-24 md:pb-0">
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-100 p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 border border-indigo-100 shadow-sm">
              <SparklesIcon size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-800">Study AI</h1>
              <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-widest flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span> Online
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 bg-slate-50 border border-slate-100 p-1.5 rounded-xl shadow-sm">
            <button 
              onClick={() => setExplainLike10(!explainLike10)}
              className={`text-xs px-3 py-1.5 rounded-lg transition-colors font-bold border ${explainLike10 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'}`}
            >
              Like I'm 10
            </button>
            <div className="w-px h-4 bg-slate-200 hidden sm:block"></div>
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en' | 'fr')}
              className="bg-transparent text-slate-600 text-xs outline-none cursor-pointer pr-2 hidden sm:block font-bold"
            >
              <option value="en">Eng</option>
              <option value="fr">Fra</option>
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full min-h-[40vh] text-center max-w-lg mx-auto">
              <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-6 shadow-sm border border-indigo-100">
                <SparklesIcon size={40} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-3 tracking-tight">How can I help you study?</h2>
              <p className="text-slate-500 text-sm mb-8 leading-relaxed">
                Snap a photo of your math problem, upload handwritten notes, or just ask a question. I can explain things simply, generate flashcards, or test your knowledge.
              </p>
              
              <div className="grid grid-cols-2 gap-3 w-full">
                <button onClick={() => setPrompt("Explain Newton's First Law of Motion with examples.")} className="p-4 bg-white border border-slate-100 shadow-sm rounded-2xl text-sm text-left hover:border-indigo-200 hover:shadow-md transition-all">
                  <span className="block text-slate-800 font-bold mb-1">Physics Check</span>
                  <span className="text-slate-500 text-xs">Newton's First Law of motion</span>
                </button>
                <button onClick={() => setPrompt("How does Photosynthesis work? Explain step by step.")} className="p-4 bg-white border border-slate-100 shadow-sm rounded-2xl text-sm text-left hover:border-indigo-200 hover:shadow-md transition-all">
                  <span className="block text-slate-800 font-bold mb-1">Biology Recap</span>
                  <span className="text-slate-500 text-xs">Steps of Photosynthesis</span>
                </button>
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-slate-200 text-slate-600' : 'bg-indigo-600 text-white shadow-md'}`}>
                {msg.role === 'user' ? <UserIcon size={16} /> : <SparklesIcon size={16} />}
              </div>
              <div className={`max-w-[85%] md:max-w-[75%] rounded-3xl p-4 md:p-5 shadow-sm ${msg.role === 'user' ? 'bg-slate-800 text-white rounded-tr-sm shadow-md' : 'bg-white border border-slate-100 text-slate-700 rounded-tl-sm'}`}>
                {msg.imageUrl && (
                  <img src={msg.imageUrl} alt="Uploaded" className="max-w-full rounded-xl mb-3 shadow-sm object-cover" />
                )}
                {msg.role === 'assistant' ? (
                  <>
                    <div className="markdown-body prose prose-slate prose-indigo max-w-none text-sm md:text-base font-medium">
                      <Markdown>{msg.text}</Markdown>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            window.speechSynthesis.cancel();
                            const utterance = new SpeechSynthesisUtterance(msg.text);
                            if (language === 'fr') utterance.lang = 'fr-FR';
                            window.speechSynthesis.speak(utterance);
                          }}
                          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors uppercase tracking-widest"
                        >
                          <Mic size={14} /> Listen
                        </button>
                        <button 
                          onClick={async () => {
                            try {
                              await addDoc(collection(db, 'users', user?.uid || '', 'bookmarks'), {
                                title: "AI Explanation",
                                content: msg.text,
                                createdAt: Date.now()
                              });
                              alert('Saved to bookmarks!');
                            } catch (e) {
                              alert('Failed to save.');
                            }
                          }}
                          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors uppercase tracking-widest"
                        >
                          <CheckCircle2 size={14} /> Save
                        </button>
                      </div>
                      <button 
                        onClick={() => handleGenerateFlashcards(msg.text)}
                        className="flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-widest bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-lg"
                      >
                        <Layers size={14} /> Flashcards
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm md:text-base leading-relaxed font-medium">{msg.text}</p>
                )}
              </div>
            </motion.div>
          ))}

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <SparklesIcon size={16} />
              </div>
              <div className="bg-white border border-slate-100 rounded-3xl rounded-tl-sm p-5 flex items-center justify-center shadow-sm">
                <div className="flex gap-1.5">
                  <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-2 h-2 bg-indigo-600 rounded-full" />
                  <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-2 h-2 bg-indigo-600 rounded-full" />
                  <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-2 h-2 bg-indigo-600 rounded-full" />
                </div>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} className="h-24" />
        </div>
      </main>

      {/* Input Area */}
      <div className="bg-white/90 backdrop-blur-md p-4 border-t border-slate-100 fixed bottom-[52px] md:bottom-0 w-full md:w-[calc(100%-16rem)] z-10">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence>
            {imagePreview && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="mb-3 relative inline-block"
              >
                <img src={imagePreview} alt="Preview" className="h-24 rounded-xl border border-slate-200 shadow-md object-cover" />
                <button 
                  onClick={() => { setSelectedImage(null); setImagePreview(null); }}
                  className="absolute -top-2 -right-2 bg-white border border-slate-200 rounded-full p-1 drop-shadow-md text-slate-500 hover:text-slate-800"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-slate-50 border border-slate-200 focus-within:border-indigo-400 focus-within:bg-white rounded-3xl p-2 flex items-end gap-2 shadow-sm transition-all focus-within:shadow-md">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleImageSelect}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-slate-400 hover:text-indigo-600 transition-colors shrink-0 bg-white hover:bg-slate-50 border border-slate-200 shadow-sm rounded-2xl"
            >
              <Camera size={22} />
            </button>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask anything about your studies..."
              className="w-full bg-transparent text-slate-800 placeholder-slate-400 resize-none outline-none py-3 px-2 max-h-32 text-sm md:text-base font-medium"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <button 
              onClick={handleSend}
              disabled={loading || (!prompt.trim() && !imagePreview)}
              className="p-3 bg-indigo-600 text-white rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors shrink-0 shadow-md"
            >
              <Send size={20} />
            </button>
          </div>
          <div className="text-center mt-2 pb-2">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Study AI can make mistakes. Verify important facts.</p>
          </div>
        </div>
      </div>
      
      {/* Flashcard Modal */}
      <AnimatePresence>
        {flashcardModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-100 shadow-sm">
                    <Layers size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 tracking-tight">Generate Flashcards</h2>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Save to your profile</p>
                  </div>
                </div>
                <button 
                  onClick={() => setFlashcardModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-700 bg-white border border-slate-200 rounded-full hover:bg-slate-100 transition-colors shadow-sm"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 flex-1 overflow-y-auto">
                {flashcardsLoading ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="flex gap-2 mb-4">
                      <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-3 h-3 bg-indigo-600 rounded-full" />
                      <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-3 h-3 bg-indigo-600 rounded-full" />
                      <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-3 h-3 bg-indigo-600 rounded-full" />
                    </div>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-sm">Analyzing text & generating cards...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="mb-6">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-2">Topic Name</label>
                      <input 
                        type="text"
                        value={flashcardTopic}
                        onChange={(e) => setFlashcardTopic(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-400 focus:outline-none transition-all"
                        placeholder="e.g. Physics Chapter 3"
                      />
                    </div>
                    
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest mb-3">Preview ({flashcards.length} cards)</h3>
                    
                    <div className="grid gap-3">
                      {flashcards.map((card, idx) => (
                        <div key={idx} className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
                          <p className="font-bold text-indigo-700 mb-1">{card.term}</p>
                          <p className="text-sm font-medium text-slate-600 leading-relaxed">{card.definition}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {!flashcardsLoading && flashcards.length > 0 && (
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                  <button 
                    onClick={handleSaveFlashcards}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-colors"
                  >
                    Save to Profile
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SparklesIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    </svg>
  );
}

function UserIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
