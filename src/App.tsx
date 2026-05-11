/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { HomeScreen } from '@/screens/HomeScreen';
import { GameScreen } from '@/screens/GameScreen';
import { DocsScreen } from '@/screens/DocsScreen';
import { RoomSetupScreen } from '@/screens/RoomSetupScreen';
import { MultiplayerGameScreen } from '@/screens/MultiplayerGameScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { useAuth } from '@/lib/firebaseHooks';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AnimatePresence, motion } from 'motion/react';
import { setSoundMuted } from '@/lib/sound';

import { SettingsScreen } from './screens/SettingsScreen';

type AppState = 'HOME' | 'PLAYING_AI' | 'MULTIPLAYER_SETUP' | 'MULTIPLAYER_GAME' | 'DOCS' | 'SETTINGS';

const BGM_URL = "/bgm.mp3";

export default function App() {
  const [appState, setAppState] = useState<AppState>('HOME');
  const [roomId, setRoomId] = useState<string | null>(null);
  const { user, loading } = useAuth();
  
  const [isMuted, setIsMuted] = useState(false);
  const [showSoundPopup, setShowSoundPopup] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const enableSound = () => {
    setShowSoundPopup(false);
    setIsMuted(false);
    setSoundMuted(false);
    if (audioRef.current) {
      audioRef.current.volume = 0.15;
      audioRef.current.play().catch(e => console.log("Initial play failed:", e));
    }
  };

  const handleMutedSetup = () => {
    setShowSoundPopup(false);
    setIsMuted(true);
    setSoundMuted(true);
  };

  useEffect(() => {
    // If user interacts via popup, we don't need this, but good as fallback
    const handleInteraction = () => {
      if (audioRef.current && !showSoundPopup && user && !isMuted) {
        audioRef.current.volume = 0.15;
        audioRef.current.play().then(() => {
          document.removeEventListener('click', handleInteraction);
          document.removeEventListener('keydown', handleInteraction);
        }).catch(e => {
          console.log("Audio waiting for more interaction:", e);
        });
      }
    };

    document.addEventListener('click', handleInteraction);
    document.addEventListener('keydown', handleInteraction);
    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
    };
  }, [user, showSoundPopup, isMuted]);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setSoundMuted(nextMuted);
    if (audioRef.current) {
      if (!nextMuted) {
        audioRef.current.volume = 0.15;
        audioRef.current.play().catch(e => console.log("Play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  };

  const startMultiplayerGame = (id: string) => {
    setRoomId(id);
    setAppState('MULTIPLAYER_GAME');
  };

  const goToLobby = (id: string | null = null) => {
    if (id) setRoomId(id);
    setAppState('MULTIPLAYER_SETUP');
  };

  if (loading) {
    return (
      <div className="w-full h-screen bg-calm-gradient text-white flex items-center justify-center font-display font-black text-2xl animate-pulse">
        LOADING...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={() => setAppState('HOME')} />;
  }

  return (
    <div className="w-full h-screen bg-calm-gradient text-white overflow-hidden selection:bg-calm-teal selection:text-calm-indigo font-sans relative">
      <audio ref={audioRef} src={BGM_URL} loop />
      
      {/* Sound Permission Popup */}
      <AnimatePresence>
        {showSoundPopup && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="glass-panel p-8 rounded-[32px] border-4 border-white flex flex-col items-center text-center max-w-xs"
            >
              <div className="w-20 h-20 bg-calm-pink rounded-full flex items-center justify-center mb-6 shadow-lg animate-bounce-soft">
                <Volume2 className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-display font-black mb-2">Enable Sound?</h2>
              <p className="text-white/80 mb-8 text-sm">For the best experience, we recommend turning on sounds.</p>
              <div className="flex flex-col gap-3 w-full">
                <Button variant="glossy" size="lg" className="w-full" onClick={enableSound}>Turn On</Button>
                <button 
                  onClick={handleMutedSetup} 
                  className="text-white/50 text-xs uppercase tracking-widest font-bold hover:text-white transition-colors"
                >
                  Stay Muted
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Mute Toggle */}
      <Button 
        variant="ghost" 
        size="sm" 
        className="absolute top-4 right-4 z-50 glass-panel rounded-full p-2 h-10 w-10 md:h-12 md:w-12"
        onClick={toggleMute}
      >
        {isMuted ? <VolumeX className="w-6 h-6 text-white/50" /> : <Volume2 className="w-6 h-6 text-white" />}
      </Button>

      {appState === 'HOME' && (
        <HomeScreen 
          onStartGame={() => setAppState('PLAYING_AI')} 
          onOpenDocs={() => setAppState('DOCS')} 
          onMultiplayer={() => goToLobby(null)}
          onOpenSettings={() => setAppState('SETTINGS')}
        />
      )}
      {appState === 'PLAYING_AI' && (
        <GameScreen onBack={() => setAppState('HOME')} />
      )}
      {appState === 'MULTIPLAYER_SETUP' && (
        <RoomSetupScreen 
          roomId={roomId} 
          onBack={() => setAppState('HOME')} 
          onRoomCreated={(id) => setRoomId(id)}
          onGameStarted={startMultiplayerGame}
        />
      )}
      {appState === 'MULTIPLAYER_GAME' && roomId && (
        <MultiplayerGameScreen 
          roomId={roomId} 
          onBack={() => setAppState('HOME')} 
        />
      )}
      {appState === 'DOCS' && (
        <DocsScreen onBack={() => setAppState('HOME')} />
      )}
      {appState === 'SETTINGS' && (
        <SettingsScreen onClose={() => setAppState('HOME')} />
      )}
    </div>
  );
}
