import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { calculateBangs } from '@/lib/gameLogic';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { ArrowLeft, User, CircleDashed } from 'lucide-react';
import { useAuth, useRoom } from '@/lib/firebaseHooks';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface Props {
  roomId: string;
  onBack: () => void;
}

export function MultiplayerGameScreen({ roomId, onBack }: Props) {
  const { user } = useAuth();
  const { room, players } = useRoom(roomId);
  
  const isHost = room?.hostId === user?.uid;
  const me = players.find(p => p.userId === user?.uid);
  const opponents = players.filter(p => p.userId !== user?.uid);

  // Auto-caller for host
  useEffect(() => {
    if (!room || !isHost || room.gameState !== 'playing') return;

    const interval = setInterval(async () => {
      // Pick a random number 1-99 that hasn't been called
      const available = Array.from({length: 99}, (_, i) => i + 1).filter(n => !room.calledNumbers.includes(n));
      if (available.length === 0) return clearInterval(interval);
      
      const newNum = available[Math.floor(Math.random() * available.length)];
      await updateDoc(doc(db, 'rooms', roomId), {
        calledNumbers: [...room.calledNumbers, newNum],
        lastCalledTime: serverTimestamp()
      });
    }, 4000); // Host calls a number every 4s

    return () => clearInterval(interval);
  }, [room?.gameState, room?.calledNumbers, isHost, roomId]);

  // Check for bangs whenever calledNumbers changes
  useEffect(() => {
    if (!me || room?.gameState !== 'playing') return;

    const myMarkedArray = me.board.map(n => room.calledNumbers.includes(n));
    const { count: newBangs } = calculateBangs(myMarkedArray);

    if (newBangs !== me.bangCount) {
      updateDoc(doc(db, 'rooms', roomId, 'players', me.userId), {
        bangCount: newBangs
      });
      // Play a small sound if someone got a new bang
      if (newBangs > me.bangCount) {
        new Audio('/start_tap.mp3').play().catch(() => {});
      }
    }

    if (newBangs >= 5 && room.gameState === 'playing') {
      updateDoc(doc(db, 'rooms', roomId), {
        gameState: 'final'
      });
    }
  }, [room?.calledNumbers, me?.board, me?.bangCount, room?.gameState, me?.userId, roomId]);

  const handleFinalPress = async () => {
    if (room?.gameState === 'final' && user) {
      // Use atomic operation if possible, but for simplicity here we just check if winner already exists
      const roomSnap = await getDoc(doc(db, 'rooms', roomId));
      if (roomSnap.exists() && roomSnap.data().winnerId) return;

      // Claim victory
      await updateDoc(doc(db, 'rooms', roomId, 'players', user.uid), {
        finalBangTime: serverTimestamp()
      });
      
      await updateDoc(doc(db, 'rooms', roomId), {
        gameState: 'finished',
        winnerId: user.uid
      });
    }
  };

  const handleTileTap = () => {
    new Audio('/tile_tap.mp3').play().catch(() => {});
  };

  if (!room || !me) return <div className="h-screen flex items-center justify-center font-display font-black text-2xl animate-pulse text-white">SYNCING...</div>;

  const myMarkedArray = me.board.map(n => room.calledNumbers.includes(n));
  const { completedIndices } = calculateBangs(myMarkedArray);

  if (room.gameState === 'setup') {
    return (
      <div className="h-screen flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-4xl font-display font-black mb-4 uppercase tracking-tighter">PREPARING...</h2>
        <div className="animate-spin text-candy-gold"><CircleDashed size={48} /></div>
      </div>
    );
  }

  if (room.gameState === 'finished') {
    const isWinner = room.winnerId === user?.uid;
    const winnerName = players.find(p => p.userId === room.winnerId)?.name || 'Someone';
    
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-candy-gradient text-white relative overflow-hidden p-6 text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="z-10 glass-panel p-8 md:p-12 rounded-[40px] shadow-2xl flex flex-col items-center border-[4px] md:border-[6px] w-full max-w-sm"
        >
          <div className={cn(
            "text-6xl md:text-8xl font-display font-black mb-2 tracking-tighter text-outline italic",
            isWinner ? "text-candy-gold" : "text-candy-pink"
          )}>
            {isWinner ? 'WIN!' : 'LOSE!'}
          </div>
          <p className="text-white/80 font-bold mb-8 uppercase tracking-widest">{isWinner ? 'You took the crown' : `${winnerName} won`}</p>
          <Button variant="glossy" onClick={onBack} size="lg" className="w-full shadow-xl">Menu</Button>
        </motion.div>
      </div>
    );
  }

  // Active game (playing or final)
  return (
    <div className="h-screen flex flex-col bg-candy-gradient relative overflow-hidden items-center justify-between pb-4 md:pb-10 font-sans text-white">
      
      {/* Header Stats */}
      <div className="w-full max-w-4xl px-4 md:px-6 py-2 md:py-4 flex justify-between items-center z-10">
        <Button variant="ghost" size="sm" onClick={onBack} className="p-2 glass-panel rounded-xl mr-2">
          <ArrowLeft className="w-5 h-5 text-white" />
        </Button>
        <div className="flex flex-1 items-center justify-between glass-panel rounded-2xl p-2 px-4 z-20 shadow-lg border-2 border-white/20 relative">
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-candy-pink border-2 border-white flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-display font-bold leading-none">YOU</span>
              <div className="flex gap-1 mt-0.5">
               {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className={cn("w-2 h-2 rounded-[2px] border", i < me.bangCount ? "bg-candy-pink border-white animate-pulse" : "bg-black/10 border-white/10")} />
               ))}
             </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 overflow-hidden ml-4">
            {opponents.slice(0, 1).map(opp => (
              <div key={opp.userId} className="flex items-center justify-end gap-2 text-right">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-display font-bold text-white/70 truncate max-w-[60px]">{opp.name}</span>
                  <div className="flex gap-0.5">
                   {Array.from({ length: 5 }).map((_, i) => (
                     <div key={i} className={cn("w-1.5 h-1.5 rounded-[1px] border", i < opp.bangCount ? "bg-candy-purple border-white" : "bg-black/20 border-white/10")} />
                   ))}
                 </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      <div className="flex-1 w-full max-w-[450px] flex flex-col items-center justify-center px-4 relative z-10 gap-4 md:gap-6">
        
        {/* Caller Status */}
        <div className="glass-panel px-4 md:px-6 py-2 rounded-2xl shadow-lg border-2 border-white/50 backdrop-blur-md flex items-center gap-3">
          <span className="font-display font-bold text-xs text-white/60 uppercase">Called</span>
          <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-xl shadow-inner flex items-center justify-center border-b-4 border-black/10">
            <AnimatePresence mode="popLayout">
              {currentNumber && (
                <motion.span
                  key={currentNumber}
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1.2, rotate: 0 }}
                  className="font-display font-black text-3xl md:text-5xl text-candy-purple"
                >
                  {currentNumber}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Player Board */}
        <div className="w-full glass-panel p-3 md:p-4 rounded-[24px] md:rounded-[32px] shadow-2xl relative overflow-hidden ring-4 ring-white/5">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />
          <div className="grid grid-cols-5 gap-1.5 md:gap-3 w-full relative z-10">
            {me.board.map((num, idx) => {
              const isMarked = room.calledNumbers.includes(num);
              return (
                <div
                  key={idx}
                  onClick={handleTileTap}
                  className={cn(
                    "aspect-square rounded-[12px] md:rounded-[16px] font-display font-bold text-xl md:text-2xl flex items-center justify-center transition-all relative overflow-hidden group active:scale-95",
                    isMarked ? "tile-marked opacity-95 scale-[1.02] shadow-lg" : "tile-base"
                  )}
                >
                  {isMarked && (
                    <motion.div
                      layoutId={`cut-${idx}`}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                    >
                      <div className={cn(
                        "w-full h-full border-2 md:border-4 rounded-[10px] md:rounded-[14px] absolute scale-90",
                        completedIndices.has(idx) ? "border-candy-gold animate-pulse" : "border-candy-orange"
                      )} />
                      <div className={cn(
                        "w-[120%] h-1 md:h-2 rotate-[-45deg] rounded-full shadow-sm",
                        completedIndices.has(idx) ? "bg-candy-gold" : "bg-candy-orange"
                      )} />
                    </motion.div>
                  )}
                  <span className={cn("relative z-10 text-outline leading-none", isMarked ? "text-white/50" : "text-white")}>{num}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SUDDEN DEATH OVERLAY */}
      <AnimatePresence>
        {room.gameState === 'final' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-candy-purple/95 backdrop-blur-md flex flex-col items-center justify-center p-4 overflow-y-auto"
          >
            <div className="flex flex-col items-center gap-8 py-10 w-full max-w-4xl">
              <motion.h2 
                initial={{ scale: 0.8 }}
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="text-4xl md:text-6xl font-display font-black text-white text-outline tracking-wider text-center italic"
              >
                SUDDEN DEATH!
              </motion.h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                {players.map(p => {
                  const pMarked = p.board.map(n => room.calledNumbers.includes(n));
                  const { completedIndices: pCompleted } = calculateBangs(pMarked);
                  const isMeLocal = p.userId === user?.uid;
                  
                  return (
                    <div key={p.userId} className={cn(
                      "glass-panel p-4 rounded-3xl border-2 flex flex-col items-center gap-3",
                      isMeLocal ? "border-candy-gold scale-105 shadow-[0_0_20px_rgba(255,215,0,0.3)]" : "border-white/20"
                    )}>
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-display font-bold text-xs uppercase tracking-widest">{isMeLocal ? 'YOU' : p.name}</span>
                        <span className="bg-candy-pink px-2 py-0.5 rounded-full text-[10px] font-black">{p.bangCount} BANGS</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1 w-full max-w-[150px]">
                        {p.board.map((n, i) => (
                           <div key={i} className={cn(
                             "aspect-square rounded-[4px] relative overflow-hidden",
                             room.calledNumbers.includes(n) ? (pCompleted.has(i) ? "bg-candy-gold" : "bg-candy-orange") : "bg-white/10"
                           )} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {me.bangCount >= 5 && (
                <motion.button
                  onPointerDown={handleFinalPress}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-48 h-48 md:w-64 md:h-64 rounded-full btn-glossy flex items-center justify-center text-4xl md:text-6xl font-display font-black text-white text-outline shadow-[0_0_50px_rgba(255,100,200,0.5)] animate-pulse-glow border-8 border-white mt-4"
                >
                  BANG!
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
