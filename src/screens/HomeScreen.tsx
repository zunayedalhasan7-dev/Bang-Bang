import { Button } from '@/components/ui/Button';
import { motion } from 'motion/react';
import { Gamepad2, Layers, Settings, Users, Heart, Coins, LogOut } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

interface Props {
  onStartGame: () => void;
  onOpenDocs: () => void;
  onMultiplayer: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({ onStartGame, onOpenDocs, onMultiplayer, onOpenSettings }: Props) {
  const handleSignOut = () => {
    signOut(auth);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 relative overflow-hidden bg-calm-gradient text-white">
      
      {/* HUD - Top Bar */}
      <div className="absolute top-4 left-4 right-4 flex justify-between z-20">
        <div className="glass-panel px-4 py-2 rounded-full flex items-center gap-2">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(i => <Heart key={i} className="w-5 h-5 fill-[#FF4136] text-[#FF4136] drop-shadow-md" />)}
          </div>
        </div>
        <div className="flex gap-2">
          <div className="glass-panel px-4 py-2 rounded-full flex items-center gap-2 font-display text-xl font-bold">
            <Coins className="w-6 h-6 text-calm-teal fill-calm-teal drop-shadow-md" />
            <span>1,250</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleSignOut} className="glass-panel rounded-full px-3" title="Sign Out">
            <LogOut className="w-5 h-5 text-white/80" />
          </Button>
        </div>
      </div>

      {/* Floating particles/shapes */}
      <motion.div 
        animate={{ y: [0, -20, 0], rotate: [0, 10, -10, 0] }} 
        transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
        className="absolute top-1/4 left-1/4 w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl rotate-12 flex items-center justify-center font-display text-xl text-white font-bold"
      >
        7
      </motion.div>
      <motion.div 
        animate={{ y: [0, 20, 0], rotate: [0, -15, 10, 0] }} 
        transition={{ repeat: Infinity, duration: 5, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-1/4 right-1/4 w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center font-display text-2xl text-white font-bold"
      >
        42
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="flex flex-col items-center z-10 w-full max-w-sm"
      >
        <div className="mb-12 text-center relative">
          <motion.div 
            className="absolute -inset-10 bg-white/20 blur-3xl rounded-full -z-10"
            animate={{ scale: [1, 1.2, 1] }} 
            transition={{ repeat: Infinity, duration: 3 }}
          />
          <div className="relative flex flex-col items-center">
            <motion.h1 
              initial={{ scale: 0.8, rotate: -5 }}
              animate={{ scale: 1, rotate: -2 }}
              whileHover={{ scale: 1.05, rotate: -1 }}
              className="text-6xl md:text-8xl font-display font-black tracking-tighter text-outline-thick text-calm-teal drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] italic leading-[0.8]"
            >
              BANG
            </motion.h1>
            <motion.h1 
              initial={{ scale: 0.8, rotate: 5 }}
              animate={{ scale: 1, rotate: 3 }}
              whileHover={{ scale: 1.05, rotate: 4 }}
              className="text-6xl md:text-8xl font-display font-black tracking-tighter text-outline-thick text-white drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] italic leading-[0.8]"
            >
              BANG
            </motion.h1>
          </div>
          <p className="mt-4 text-lg font-bold text-white/90 drop-shadow-md font-sans">Mark Numbers. Build Bangs. Strike First.</p>
        </div>

        <div className="flex flex-col gap-5 w-full mt-4">
          <Button variant="glossy" size="xl" soundType="start" className="w-full gap-3 shadow-[0_10px_25px_rgba(0,0,0,0.3)] animate-bounce-soft" onClick={onStartGame}>
            <Gamepad2 className="w-8 h-8" strokeWidth={3} />
            PLAY
          </Button>
          
          <div className="grid grid-cols-2 gap-4">
             <Button variant="primary" size="md" className="gap-2" onClick={onMultiplayer}>
               <Users className="w-5 h-5" /> Multiplayer
             </Button>
             <Button variant="primary" size="md" className="gap-2 opacity-80" onClick={onOpenDocs}>
               <Layers className="w-5 h-5" /> Map
             </Button>
          </div>

          <Button variant="ghost" size="md" className="mt-2 gap-2 text-sm font-bold opacity-80 hover:opacity-100 uppercase" onClick={onOpenSettings}>
            <Settings className="w-5 h-5" /> Settings
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
