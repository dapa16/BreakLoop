import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  addDoc,
  collection,
  serverTimestamp,
  increment,
  onSnapshot
} from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { ChallengeType, UserProfile, OperationType } from './types';
import { handleFirestoreError, cn } from './lib/utils';
import { calculateLevel, REWARDS, CHALLENGE_DATA } from './lib/constants';
import { 
  Zap, 
  Accessibility, 
  Droplets, 
  User as UserIcon, 
  LogOut, 
  Timer, 
  Trophy, 
  Settings,
  ChevronRight,
  ShieldCheck,
  Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- AUTH COMPONENT ---
const AuthScreen = () => {
  const login = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider).catch(console.error);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-deep text-slate-200">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center space-y-12 max-w-md w-full"
      >
        <div className="space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-accent to-accent-light flex items-center justify-center shadow-lg shadow-accent/20 mx-auto mb-6">
            <Zap size={32} className="text-deep font-bold" />
          </div>
          <h1 className="text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            BreakLoop
          </h1>
          <p className="text-slate-500 font-medium tracking-wide">MASTER YOUR DOPAMINE. REGAIN THE REAL.</p>
        </div>
        
        <div className="p-10 glass-panel">
          <p className="mb-8 text-slate-400 font-medium">Synchronize your awareness and begin the disruption of the digital loop.</p>
          <button 
            onClick={login}
            className="w-full action-button text-lg flex items-center justify-center gap-3"
          >
            <ShieldCheck size={20} />
            Begin Synchronicity
          </button>
        </div>
        
        <div className="flex justify-center gap-8 text-[11px] uppercase tracking-[0.3em] font-black text-slate-700">
          <span>Discipline</span>
          <span>•</span>
          <span>Focus</span>
          <span>•</span>
          <span>Growth</span>
        </div>
      </motion.div>
    </div>
  );
};

// --- MAIN APP ---
export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'dash' | 'profile'>('dash');
  const [breakTime, setBreakTime] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState<ChallengeType | null>(null);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let interval: any;
    if (activeChallenge && countdown > 0) {
      interval = setInterval(() => {
        setCountdown(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeChallenge, countdown]);

  const startChallenge = (type: ChallengeType) => {
    setActiveChallenge(type);
    setCountdown(CHALLENGE_DATA[type].durationSec);
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        setLoading(true);
        // Sync Profile
        const userRef = doc(db, 'users', u.uid);
        const unsubscribe = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            setProfile({ uid: u.uid, ...snap.data() } as UserProfile);
          } else {
            // Initialize User
            const newProfile = {
              username: u.displayName || 'Breaker',
              email: u.email || '',
              level: 1,
              exp: 0,
              createdAt: new Date().toISOString(),
              borderId: 'none'
            };
            setDoc(userRef, newProfile).catch(e => handleFirestoreError(e, OperationType.CREATE, `users/${u.uid}`));
          }
          setLoading(false);
        });
        return () => unsubscribe();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
  }, []);

  const handleChallengeComplete = async (type: ChallengeType) => {
    if (!user || !profile) return;
    
    const expGain = CHALLENGE_DATA[type].exp;
    const challengeRef = collection(db, 'challenges');
    const userRef = doc(db, 'users', user.uid);

    try {
      // Add log
      await addDoc(challengeRef, {
        userId: user.uid,
        type,
        completedAt: serverTimestamp(),
        expEarned: expGain
      });

      // Update user
      await updateDoc(userRef, {
        exp: increment(expGain),
        // Calculate level is done in UI or I could logic it here too
      });

      // Close break mode
      setBreakTime(false);
      setActiveChallenge(null);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'challenges');
    }
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center font-display text-4xl animate-pulse">LOADING...</div>;
  if (!user) return <AuthScreen />;

  const stats = profile ? calculateLevel(profile.exp) : null;

  return (
    <div className="min-h-screen bg-deep text-slate-200 font-sans flex flex-col overflow-hidden">
      {/* Navigation */}
      <nav className="h-20 px-8 flex items-center justify-between border-b border-white/5 bg-panel shrink-0">
        <div 
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => setView('dash')}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-accent to-accent-light flex items-center justify-center shadow-lg shadow-accent/20 group-hover:scale-105 transition-transform">
             <Zap size={20} className="text-deep font-bold" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            BreakLoop
          </h1>
        </div>
        
        <div className="flex items-center gap-6">
          {profile && (
            <div className="hidden sm:flex items-center gap-4 bg-white/5 px-4 py-2 rounded-full border border-white/10">
              <div className="flex flex-col items-end leading-none">
                <span className="text-[9px] uppercase tracking-widest text-accent font-black">Progress</span>
                <span className="text-sm font-bold">Lvl {stats?.level}</span>
              </div>
              <div className="w-[1px] h-6 bg-white/10"></div>
              <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-accent" 
                  initial={{ width: 0 }}
                  animate={{ width: `${stats?.progress}%` }}
                />
              </div>
            </div>
          )}
          
          <button 
            onClick={() => setView(view === 'dash' ? 'profile' : 'dash')}
            className="ghost-button"
          >
            {view === 'dash' ? <UserIcon size={18} /> : <Timer size={18} />}
          </button>
          
          <button onClick={() => signOut(auth)} className="ghost-button hover:text-red-500">
            <LogOut size={18} />
          </button>
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto px-8 pt-10 pb-20">
        <div className="max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {view === 'dash' ? (
              <Dashboard key="dash" setBreakTime={setBreakTime} profile={profile} stats={stats} />
            ) : (
              <ProfilePage key="profile" profile={profile} stats={stats} />
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-12 bg-panel border-t border-white/5 px-8 flex items-center justify-between shrink-0">
        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">
          Background Monitor: <span className="text-accent">Active</span>
        </p>
        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest italic">In Silence We Observe</p>
      </footer>

      {/* Break Time Overlay */}
      <AnimatePresence>
        {breakTime && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0F1115] text-slate-200 flex items-center justify-center p-6 backdrop-blur-xl"
          >
            <div className="w-full max-w-4xl text-center space-y-12">
              {!activeChallenge ? (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="space-y-8"
                >
                  <div className="w-24 h-24 rounded-3xl bg-accent flex items-center justify-center shadow-[0_0_30px_rgba(20,184,166,0.2)] mx-auto mb-4 animate-bounce">
                    <ShieldCheck size={48} className="text-deep font-bold" />
                  </div>
                  <h2 className="text-7xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-accent to-accent-light">LOOP BROKEN</h2>
                  <p className="text-xl text-slate-400 font-bold tracking-widest uppercase">Passage requires intervention</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
                    {Object.entries(CHALLENGE_DATA).map(([key, data]) => (
                      <button
                        key={key}
                        onClick={() => startChallenge(key as ChallengeType)}
                        className="bg-surface p-8 rounded-3xl border border-white/5 group hover:border-accent/40 transition-all text-left shadow-xl"
                      >
                        <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mb-6 group-hover:bg-accent/10 transition-colors">
                          {key === 'push_up' && <Zap size={28} className="text-slate-400 group-hover:text-accent" />}
                          {key === 'stretch' && <Accessibility size={28} className="text-slate-400 group-hover:text-accent" />}
                          {key === 'drink_water' && <Droplets size={28} className="text-slate-400 group-hover:text-accent" />}
                        </div>
                        <h3 className="text-xl font-bold mb-1">{data.name}</h3>
                        <p className="text-slate-500 text-sm mb-4">{data.count}</p>
                        <div className="text-xs font-bold text-accent tracking-widest uppercase">+{data.exp} EXP</div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="space-y-10"
                >
                  <span className="text-xs uppercase tracking-[0.3em] font-bold text-slate-500">Active Ritual</span>
                  <h2 className="text-8xl font-bold tracking-tight">
                    {CHALLENGE_DATA[activeChallenge].name}
                  </h2>
                  <div className="flex flex-col items-center gap-6">
                    <div className="inline-block px-10 py-5 bg-white/5 rounded-3xl border border-white/10 text-4xl font-bold">
                      {CHALLENGE_DATA[activeChallenge].count}
                    </div>
                    
                    {countdown > 0 ? (
                      <div className="flex flex-col items-center gap-2">
                        <div className="text-6xl font-mono text-accent font-bold tabular-nums">
                          {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
                        </div>
                        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Remaining Vigil</span>
                      </div>
                    ) : (
                      <div className="text-accent font-bold uppercase tracking-widest animate-pulse">
                        Target Reached
                      </div>
                    )}
                  </div>
                  
                  <div className="pt-10">
                    <button 
                      onClick={() => handleChallengeComplete(activeChallenge)}
                      className={cn(
                        "action-button text-2xl px-16 py-6 transition-all",
                        countdown > 0 && "opacity-50 cursor-not-allowed scale-95"
                      )}
                      disabled={countdown > 0}
                    >
                      {countdown > 0 ? "STAY THE COURSE" : "CHALLENGE COMPLETE"}
                    </button>
                  </div>
                  
                  <button 
                    onClick={() => setActiveChallenge(null)}
                    className="text-slate-500 font-bold text-xs uppercase tracking-widest hover:text-white transition-colors"
                  >
                    Reselect Intervention
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- DASHBOARD ---
function Dashboard({ setBreakTime, profile, stats }: any) {
  const [timer, setTimer] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isScrolling) {
      interval = setInterval(() => {
        setTimer(t => t + 1);
        // Every 15 minutes (900 seconds) trigger a break
        if (timer > 0 && timer % 900 === 0) { 
          setIsScrolling(false);
          setBreakTime(true);
          setTimer(0);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isScrolling, timer, setBreakTime]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-10"
    >
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="space-y-2">
          <h2 className="text-4xl font-bold tracking-tight">Status Insight</h2>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Environmental Sync Active</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-accent/10 text-accent px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase animate-pulse">
            Vigilance Active
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Monitoring Card */}
        <div className="md:col-span-2 glass-panel p-10 flex flex-col items-center justify-center text-center space-y-8 relative overflow-hidden">
          {/* Decorative gradients */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -ml-32 -mb-32" />
          
          <div className={cn(
            "w-24 h-24 rounded-full border-4 flex items-center justify-center transition-all duration-700",
            isScrolling ? "border-accent shadow-[0_0_40px_rgba(20,184,166,0.3)] animate-pulse" : "border-white/10"
          )}>
            <Timer size={40} className={cn("transition-colors", isScrolling ? "text-accent" : "text-slate-600")} />
          </div>
          
          <div className="space-y-2 relative z-10">
            <h3 className="text-3xl font-bold uppercase tracking-tight">
              {isScrolling ? `Monitoring Loop...` : "System Dormant"}
            </h3>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest leading-relaxed">
              {isScrolling 
                ? `Current active window: ${Math.floor(timer / 60)}m ${timer % 60}s | Milestone: 15:00` 
                : "Start the background scanner to begin detox"}
            </p>
          </div>

          <button 
            onClick={() => setIsScrolling(!isScrolling)}
            className={cn(
              "action-button text-lg px-12 relative z-10",
              isScrolling && "from-red-500 to-rose-600 shadow-red-500/20"
            )}
          >
            {isScrolling ? "Suspend Vigil" : "Engage Protocol"}
          </button>
        </div>

        {/* Gamification Sidebar */}
        <div className="space-y-6">
          <div className="glass-panel p-8 space-y-6">
            <div className="flex justify-between items-end">
              <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Resonance Level</span>
              <span className="text-2xl font-bold italic">Lvl {stats?.level}</span>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 px-1">
                <span>XP Progress</span>
                <span className="text-white">{stats?.currentLevelExp} / {stats?.nextLevelExp}</span>
              </div>
              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  className="h-full bg-gradient-to-r from-accent to-accent-light"
                  initial={{ width: 0 }}
                  animate={{ width: `${stats?.progress}%` }}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-white/5 space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <ShieldCheck size={16} className="text-accent" />
                <span className="text-slate-400">Total Interventions: </span>
                <span className="font-bold ml-auto">{Math.floor(profile?.exp / 20) || 0}</span>
              </div>
            </div>
          </div>

          <div className="glass-panel p-8 bg-panel">
            <div className="flex items-center gap-3 mb-6">
              <Trophy size={18} className="text-accent" />
              <span className="text-[10px] uppercase tracking-widest font-bold">Unlocks</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {REWARDS.slice(0, 5).map(r => (
                <div 
                  key={r.id}
                  className={cn(
                    "w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-all",
                    r.color,
                    (stats?.level || 1) < r.minLevel ? "opacity-20 grayscale border-white/5 bg-white/5" : "bg-accent/5 ring-1 ring-accent/20"
                  )}
                >
                  <span className="text-[10px] font-bold">{(stats?.level || 1) < r.minLevel ? '?' : r.name[0]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}

// --- PROFILE PAGE ---
function ProfilePage({ profile, stats }: any) {
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile?.username || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [selectedBorder, setSelectedBorder] = useState(profile?.borderId || 'none');

  const saveProfile = async () => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        username,
        email,
        borderId: selectedBorder
      });
      setEditing(false);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const currentBorderColor = REWARDS.find(r => r.id === (editing ? selectedBorder : profile?.borderId))?.color || 'border-white/10';

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="flex flex-col md:flex-row gap-8"
    >
      {/* Left: Profile Editor */}
      <div className="flex-[1.4] flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold mb-2 tracking-tight">Identity Synthesis</h1>
          <p className="text-slate-500 text-sm font-medium">Customize your digital representation and progress metrics.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-widest text-slate-400 font-bold ml-1">Callsign</label>
            <input 
              disabled={!editing}
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="input-field disabled:opacity-50"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-widest text-slate-400 font-bold ml-1">Network Address</label>
            <input 
              disabled={!editing}
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="input-field disabled:opacity-50"
            />
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[11px] uppercase tracking-widest text-slate-400 font-bold ml-1">Active Aura (Borders)</label>
          <div className="flex flex-wrap gap-4">
            {REWARDS.map(r => (
              <button 
                key={r.id}
                disabled={!editing || (stats?.level || 1) < r.minLevel}
                onClick={() => setSelectedBorder(r.id)}
                className={cn(
                  "w-20 h-20 rounded-2xl bg-surface border-2 transition-all flex flex-col items-center justify-center gap-1 group relative overflow-hidden",
                  selectedBorder === r.id ? "border-accent ring-2 ring-accent/20" : "border-white/5",
                  (stats?.level || 1) < r.minLevel && "opacity-30 cursor-not-allowed grayscale"
                )}
              >
                <div className={cn("w-8 h-8 rounded-full bg-slate-800 border-2", r.color)}></div>
                <span className="text-[8px] font-bold uppercase truncate w-full px-1">{r.name}</span>
                {selectedBorder === r.id && (
                  <div className="absolute top-1 right-1">
                    <ShieldCheck size={12} className="text-accent" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-6">
          <button 
            onClick={() => editing ? saveProfile() : setEditing(true)}
            className="w-full action-button py-4 flex items-center justify-center gap-2"
          >
            {editing ? <ShieldCheck size={18} /> : <Edit2 size={18} />}
            {editing ? "COMMIT CHANGES" : "SYNCHRONIZE IDENTITY"}
          </button>
        </div>
      </div>

      {/* Right: Visual Identity Card */}
      <div className="flex-1">
        <div className="glass-panel h-full p-8 flex flex-col items-center justify-between shadow-2xl bg-[#1A1D23]">
          <div className="text-center w-full">
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold block mb-8 underline decoration-accent decoration-2 underline-offset-8">Preview Aspect</span>
            
            {/* Avatar Preview with Border */}
            <div className="relative inline-block mb-8">
              <div className={cn(
                "w-48 h-48 rounded-full border-8 p-2 transition-all duration-500 shadow-[0_0_40px_rgba(20,184,166,0.1)]",
                currentBorderColor.replace('border-', 'border-').replace('none', 'white/10')
              )}>
                <div className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border-2 border-white/10">
                   <img 
                    src={`https://api.dicebear.com/7.x/shapes/svg?seed=${username}&backgroundColor=0f172a`} 
                    alt="Avatar" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              <div className="absolute -bottom-2 right-4 bg-accent text-deep text-xs font-black px-4 py-1.5 rounded-full shadow-lg">
                LVL {stats?.level}
              </div>
            </div>

            <h2 className="text-3xl font-bold mb-1 tracking-tight">{username}</h2>
            <p className="text-accent text-sm font-medium italic opacity-80">"Disrupting the loop..."</p>
          </div>

          {/* Level & Stats Recap */}
          <div className="w-full space-y-6 pt-8 border-t border-white/5">
            <div className="space-y-2">
              <div className="flex justify-between text-[11px] font-bold px-1">
                <span className="text-slate-500 uppercase tracking-widest">Resonance Intensity</span>
                <span className="text-white">{stats?.currentLevelExp} / {stats?.nextLevelExp}</span>
              </div>
              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-gradient-to-r from-accent to-accent-light rounded-full transition-all duration-500"
                  style={{ width: `${stats?.progress}%` }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-center">
                <span className="block text-2xl font-bold text-white italic">{Math.floor(profile?.exp / 40) || 0}</span>
                <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Pushups</span>
              </div>
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5 text-center">
                <span className="block text-2xl font-bold text-white italic">{Math.floor(profile?.exp / 15) || 0}</span>
                <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Hydrations</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
