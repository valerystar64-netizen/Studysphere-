import { useState } from 'react';
import { useAuth } from '../AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, BarChart2, BookOpen, Clock, Lightbulb, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('TRAINING');

  const tabs = ['TRAINING', 'PROGRESS', 'STATISTICS'];

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-800 font-sans pb-24 md:pb-0 overflow-x-hidden">
      <div className="max-w-md mx-auto bg-[#F8F9FC] min-h-screen relative shadow-2xl">
        
        {/* Header Content */}
        <div className="p-6 pt-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-slate-200 flex items-center justify-center text-slate-400">
                    <UserIcon />
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-slate-800 tracking-tight">{user?.displayName || 'Robert Ross'}</span>
                <span className="text-[10px] uppercase tracking-widest text-[#FF2D55] font-bold">Beginner level</span>
              </div>
            </div>
            <button className="text-slate-400 hover:text-slate-600 transition-colors">
              <Settings size={22} />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center justify-between border-b border-slate-200/60 pb-[2px] mb-8 relative">
             {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`text-[11px] font-bold tracking-widest uppercase pb-3 px-2 transition-colors relative ${activeTab === tab ? 'text-[#FF2D55]' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {tab === 'PROGRESS' && activeTab === tab ? (
                    <div className="bg-[#FF2D55] text-white px-6 py-1.5 rounded-full -mt-1.5 shadow-sm shadow-rose-500/20">{tab}</div>
                  ) : tab}

                  {activeTab === tab && tab !== 'PROGRESS' && (
                    <motion.div 
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#FF2D55] rounded-t-full"
                    />
                  )}
                </button>
             ))}
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'TRAINING' && (
              <motion.div 
                key="training"
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 tracking-tight shrink-0 flex items-center gap-2">Choose Direction <ChevronDownIcon /></h2>
                    <p className="text-[10px] text-slate-400 font-medium tracking-wide">Click on the card</p>
                  </div>
                </div>

                {/* Cards Grid */}
                <div className="grid grid-cols-2 gap-4 mb-10">
                  {/* Blue Card */}
                  <div className="bg-gradient-to-br from-[#3092FF] to-[#177AE3] rounded-[24px] p-5 text-white shadow-lg shadow-blue-500/30 flex flex-col items-center justify-center relative overflow-hidden h-[160px] cursor-pointer hover:scale-[1.02] transition-transform">
                    <BookOpen size={18} className="mb-2 opacity-80" />
                    <h3 className="text-3xl font-bold tracking-tight mb-4">1.650</h3>
                    <div className="absolute bottom-0 left-0 right-0 w-full">
                       <WaveSVG />
                    </div>
                    <span className="text-[10px] font-medium absolute bottom-3 uppercase tracking-widest opacity-90 text-center w-full block">Total Reading</span>
                  </div>

                  {/* Red Card */}
                  <div className="bg-gradient-to-br from-[#FF2D55] to-[#E51D42] rounded-[24px] p-5 text-white shadow-lg shadow-rose-500/30 flex flex-col items-center justify-center relative overflow-hidden h-[160px] cursor-pointer hover:scale-[1.02] transition-transform">
                    <BarChart2 size={18} className="mb-2 opacity-80" />
                    <h3 className="text-3xl font-bold tracking-tight mb-4">650</h3>
                    <div className="absolute bottom-0 left-0 right-0 w-full">
                       <WaveSVG />
                    </div>
                    <span className="text-[10px] font-medium absolute bottom-3 uppercase tracking-widest opacity-90 text-center w-full block">Total Practiced</span>
                  </div>

                  {/* Orange Card */}
                  <div className="bg-gradient-to-br from-[#FF823A] to-[#E86D27] rounded-[24px] p-5 text-white shadow-lg shadow-orange-500/30 flex flex-col items-center justify-center relative overflow-hidden h-[160px] cursor-pointer hover:scale-[1.02] transition-transform">
                    <Lightbulb size={18} className="mb-2 opacity-80" />
                    <h3 className="text-3xl font-bold tracking-tight mb-4">650</h3>
                    <div className="absolute bottom-0 left-0 right-0 w-full">
                       <WaveSVG />
                    </div>
                    <span className="text-[10px] font-medium absolute bottom-3 uppercase tracking-widest opacity-90 text-center w-full block">Total Learned</span>
                  </div>

                  {/* Purple Card */}
                  <div className="bg-gradient-to-br from-[#A55EFE] to-[#8C46DF] rounded-[24px] p-5 text-white shadow-lg shadow-purple-500/30 flex flex-col items-center justify-center relative overflow-hidden h-[160px] cursor-pointer hover:scale-[1.02] transition-transform">
                    <Clock size={18} className="mb-2 opacity-80" />
                    <h3 className="text-3xl font-bold tracking-tight mb-4">1.650</h3>
                    <div className="absolute bottom-0 left-0 right-0 w-full">
                       <WaveSVG />
                    </div>
                    <span className="text-[10px] font-medium absolute bottom-3 uppercase tracking-widest opacity-90 text-center w-full block">Total Time</span>
                  </div>
                </div>

                <Link to="/ai" className="block w-full">
                  <button className="w-full bg-gradient-to-r from-[#FF2D55] to-[#FF476B] text-white py-4 rounded-full font-bold uppercase tracking-widest text-sm shadow-xl shadow-rose-500/40 hover:opacity-90 transition-opacity active:scale-[0.98]">
                    BEGIN SESSION
                  </button>
                </Link>
              </motion.div>
            )}

            {activeTab === 'PROGRESS' && (
              <motion.div 
                key="health"
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                  <div className="mb-4 text-[#FF2D55] font-bold text-sm tracking-widest">Performance</div>
                  
                  {/* Heartbeat Graph Card */}
                  <div className="bg-white rounded-[24px] p-6 shadow-xl shadow-slate-200/50 mb-6">
                    <div className="flex flex-col items-center justify-center text-slate-800 mb-2">
                       <div className="text-5xl font-light text-slate-300 font-mono">148<span className="text-xl">xp</span></div>
                       <div className="text-[10px] uppercase font-bold text-[#FF2D55] mt-1 tracking-widest">Average Focus</div>
                    </div>
                    <div className="relative h-24 my-4 flex items-center justify-center">
                       <HeartbeatSVG />
                       <Heart size={36} className="text-[#FF2D55] absolute fill-[#FF2D55]" />
                    </div>
                  </div>

                  {/* Dense Bar Chart Card */}
                  <div className="bg-white rounded-[24px] p-6 shadow-xl shadow-slate-200/50 mb-8">
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">Statistic Graph</p>
                     
                     <div className="flex gap-1 h-32 items-end justify-between px-2 opacity-80">
                       {Array.from({length: 40}).map((_, i) => (
                         <div key={i} className={`w-1.5 rounded-t-sm ${i % 3 === 0 ? 'h-[90%] bg-[#FF2D55]' : (i % 5 === 0 ? 'h-[60%] bg-[#FF2D55]' : 'h-[30%] bg-[#FF2D55]')}`}></div>
                       ))}
                     </div>

                     <div className="flex justify-between mt-8 border-t border-slate-100 pt-6">
                        {[
                          { val: '+6000', icon: <BookOpen size={14} className="mb-1" /> },
                          { val: '+9500', icon: <Clock size={14} className="mb-1" /> },
                          { val: '+1100', icon: <Lightbulb size={14} className="mb-1" /> }
                        ].map((stat, i) => (
                          <div key={i} className="flex flex-col items-center">
                             {stat.icon}
                             <span className="font-bold text-slate-800 text-lg">{stat.val}</span>
                             <button className="mt-3 text-[10px] bg-[#FF2D55] text-white px-4 py-1.5 rounded-full font-bold uppercase tracking-widest shadow-md shadow-rose-500/20 active:scale-95">Remove</button>
                          </div>
                        ))}
                     </div>
                  </div>

                  {/* Calendar Strip */}
                  <div className="flex justify-between items-center bg-white rounded-3xl p-3 shadow-sm border border-slate-100">
                     {[
                       { day: 'Mon', date: 24 },
                       { day: 'Tue', date: 25 },
                       { day: 'Wed', date: 26 },
                       { day: 'Thu', date: 27 },
                       { day: 'Fri', date: 28, active: true }
                     ].map((d, i) => (
                       <div key={i} className={`flex flex-col items-center justify-center p-3 rounded-2xl min-w-[3.5rem] transition-colors ${d.active ? 'bg-[#FF2D55] text-white shadow-lg shadow-rose-500/30' : 'text-slate-400 hover:bg-slate-50'}`}>
                          <span className="text-[11px] font-bold tracking-widest uppercase mb-1">{d.day}</span>
                          <span className={`text-lg font-bold ${d.active ? 'text-white' : 'text-slate-700'}`}>{d.date}</span>
                       </div>
                     ))}
                  </div>

              </motion.div>
            )}

            {activeTab === 'STATISTICS' && (
              <motion.div 
                key="stats"
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
              >
                 <h3 className="text-[10px] font-bold tracking-widest uppercase mb-6 text-slate-400">Statistic Graph <br/><span className="text-xs text-slate-800 font-medium normal-case">All directions</span></h3>
                 
                 {/* Fake donut chart card */}
                 <div className="bg-white rounded-[24px] p-6 shadow-xl shadow-slate-200/50 flex justify-center mb-6 relative">
                    <svg viewBox="0 0 100 100" className="w-56 h-56 rotate-[-90deg]">
                       <circle cx="50" cy="50" r="40" stroke="#F1F5F9" strokeWidth="12" fill="none" />
                       <circle cx="50" cy="50" r="40" stroke="#FF823A" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="60" fill="none" strokeLinecap="round" />
                       <circle cx="50" cy="50" r="40" stroke="#FF2D55" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="180" fill="none" strokeLinecap="round" />
                       <circle cx="50" cy="50" r="40" stroke="#3092FF" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="240" fill="none" strokeLinecap="round" />
                       <circle cx="50" cy="50" r="40" stroke="#A55EFE" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="210" fill="none" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center mt-4">
                       <span className="text-4xl font-bold text-slate-800 tracking-tight">4900</span>
                    </div>
                 </div>

                 {/* Legend */}
                 <div className="bg-white rounded-[24px] p-6 shadow-xl shadow-slate-200/50 mb-6">
                   <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                     <div>
                       <div className="w-full h-2 bg-[#ADA6FE] rounded-full mb-1"></div>
                       <span>52%</span>
                     </div>
                     <div>
                       <div className="w-full h-2 bg-[#FF823A] rounded-full mb-1"></div>
                       <span>18%</span>
                     </div>
                     <div>
                       <div className="w-full h-2 bg-[#FF2D55] rounded-full mb-1"></div>
                       <span>50%</span>
                     </div>
                     <div>
                       <div className="w-full h-2 bg-[#3092FF] rounded-full mb-1"></div>
                       <span>50%</span>
                     </div>
                   </div>
                 </div>

                 {/* Fake line graph */}
                 <div className="bg-white rounded-[24px] p-6 shadow-xl shadow-slate-200/50 mb-6">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-6 border-b border-slate-100 pb-2">Statistic Graph</p>
                    <div className="relative h-20 flex items-center justify-center overflow-hidden">
                       <svg viewBox="0 0 100 20" className="w-full h-full opacity-100 absolute" preserveAspectRatio="none">
                         <path d="M0 15 Q20 5 30 15 T60 5 T100 10" fill="none" stroke="#FF2D55" strokeWidth="1" />
                         <path d="M0 10 Q15 20 40 10 T80 15 T100 5" fill="none" stroke="#A55EFE" strokeWidth="1" />
                         <circle cx="30" cy="15" r="1.5" fill="white" stroke="#FF2D55" strokeWidth="0.5"/>
                         <circle cx="60" cy="5" r="1.5" fill="white" stroke="#FF2D55" strokeWidth="0.5"/>
                         <circle cx="40" cy="10" r="1.5" fill="white" stroke="#A55EFE" strokeWidth="0.5"/>
                         <circle cx="80" cy="15" r="1.5" fill="white" stroke="#A55EFE" strokeWidth="0.5"/>
                       </svg>
                    </div>
                 </div>

                 {/* Fake bar chart */}
                 <div className="bg-white rounded-[24px] p-6 shadow-xl shadow-slate-200/50 mb-10">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-6 border-b border-slate-100 pb-2">Statistic Graph</p>
                    <div className="flex items-end justify-between px-2 h-24 mt-4">
                        <div className="w-3 bg-blue-500 rounded-t-full h-[60%]"></div>
                        <div className="w-3 bg-orange-400 rounded-t-full h-[80%]"></div>
                        <div className="w-3 bg-rose-500 rounded-t-full h-[100%]"></div>
                        <div className="w-3 bg-purple-500 rounded-t-full h-[40%]"></div>
                        <div className="w-3 bg-yellow-400 rounded-t-full h-[70%]"></div>
                        <div className="w-3 bg-blue-500 rounded-t-full h-[30%]"></div>
                        <div className="w-3 bg-orange-400 rounded-t-full h-[65%]"></div>
                        <div className="w-3 bg-rose-500 rounded-t-full h-[90%]"></div>
                        <div className="w-3 bg-purple-500 rounded-t-full h-[50%]"></div>
                    </div>
                 </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function UserIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
      <circle cx="12" cy="7" r="4"></circle>
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  );
}

function WaveSVG() {
  return (
    <svg viewBox="0 0 100 20" className="w-full h-12 opacity-30" preserveAspectRatio="none">
      <path d="M0 20 V10 Q10 0 25 10 T50 10 T75 10 T100 10 V20" fill="currentColor" />
    </svg>
  );
}

function HeartbeatSVG() {
  return (
    <svg viewBox="0 0 200 40" className="w-full h-full text-[#FF2D55] opacity-50 stroke-current" preserveAspectRatio="none">
      <polyline points="0,20 20,20 30,10 40,30 50,5 60,35 70,20 80,20 90,5 100,20 110,35 120,5 130,20 140,0 150,40 160,20 170,10 180,25 190,20 200,20" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-[pulse_1.5s_ease-in-out_infinite]" />
      <polyline points="20,20 30,10 40,30 50,5 60,35 70,20" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" stroke="#FF2D55" className="animate-[pulse_1s_ease-in-out_infinite]" />
      <polyline points="130,20 140,0 150,40 160,20" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" stroke="#FF2D55" className="animate-[pulse_1s_ease-in-out_infinite] delay-100" />
    </svg>
  );
}

