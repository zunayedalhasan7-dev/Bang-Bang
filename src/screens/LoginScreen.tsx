import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup, signInAnonymously } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { Button } from '@/components/ui/Button';
import { Gamepad2 } from 'lucide-react';

interface Props {
  onLoginSuccess: () => void;
}

export function LoginScreen({ onLoginSuccess }: Props) {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onLoginSuccess();
    } catch (error) {
      console.error("Google Auth Error", error);
      alert("Failed to sign in with Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      await signInAnonymously(auth);
      onLoginSuccess();
    } catch (error) {
      console.error("Guest Auth Error", error);
      alert("Failed to sign in as guest.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 relative overflow-hidden bg-candy-gradient text-white">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel p-10 rounded-[40px] shadow-2xl flex flex-col items-center border-[4px] border-white max-w-sm w-full"
      >
        <Gamepad2 className="w-20 h-20 text-candy-gold drop-shadow-xl mb-4 animate-bounce-soft" />
        
        <div className="relative mb-6 flex flex-col items-center">
          <motion.h1 
            initial={{ scale: 0.8, rotate: -5 }}
            animate={{ scale: 1, rotate: -2 }}
            className="text-6xl md:text-7xl font-display font-black tracking-tighter text-outline-thick text-candy-gold drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] italic"
          >
            BANG
          </motion.h1>
          <motion.h1 
            initial={{ scale: 0.8, rotate: 5 }}
            animate={{ scale: 1, rotate: 3 }}
            className="text-6xl md:text-7xl font-display font-black tracking-tighter text-outline-thick text-white drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] italic -mt-6 ml-6 md:ml-8"
          >
            BANG
          </motion.h1>
        </div>

        <p className="text-white/90 font-black mb-10 font-sans tracking-[0.2em] text-xs uppercase bg-black/20 px-4 py-1 rounded-full">
          The Ultimate Battle
        </p>

        <div className="flex flex-col gap-4 w-full">
          <Button 
            variant="glossy" 
            size="lg" 
            className="w-full text-xl shadow-[0_5px_15px_rgba(0,0,0,0.2)]"
            onClick={handleGoogleLogin}
            disabled={loading}
          >
            <svg className="w-6 h-6 mr-3" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Google
          </Button>

          <div className="relative flex items-center justify-center my-2">
            <hr className="w-full border-white/20" />
            <span className="absolute bg-candy-gradient px-2 text-xs font-bold uppercase tracking-wider rounded text-white/80">OR</span>
          </div>

          <Button 
            variant="primary" 
            size="lg" 
            className="w-full"
            onClick={handleGuestLogin}
            disabled={loading}
          >
            Continue as Guest
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
