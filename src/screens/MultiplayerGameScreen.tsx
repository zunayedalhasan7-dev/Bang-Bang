import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { calculateBangs } from '@/lib/gameLogic';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { ArrowLeft, User, CircleDashed } from 'lucide-react';
import { useAuth, useRoom } from '@/lib/firebaseHooks';
import { doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { playSound } from '@/lib/sound';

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
        playSound('start');
      }
    }
  }, [room?.calledNumbers, me?.board, me?.bangCount, room?.gameState, me?.userId, roomId]);

  const handleFinalPress = async () => {
    if (room?.gameState === 'playing' && user) {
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

  useEffect(() => {
    if (room?.gameState === 'finished' && room.winnerId) {
      if (room.winnerId === user?.uid) {
        playSound('win');
      } else {
        playSound('lose');
      }
    }
  }, [room?.gameState, room?.winnerId, user?.uid]);

  const [wheelState, setWheelState] = useState<'IDLE' | 'SPINNING' | 'STOPPED' | 'DONE'>('IDLE');

  useEffect(() => {
    if (room?.gameState === 'playing') {
      if (room.calledNumbers.length === 0 && wheelState === 'IDLE') {
        // Only show if the game just started (within last 10s)
        const startTimeMs = room.startTime?.toMillis?.() || Date.now();
        const timeSinceStart = Date.now() - startTimeMs;
        
        if (timeSinceStart < 10000) {
          setWheelState('SPINNING');
          
          const stopTimer = setTimeout(() => {
            setWheelState('STOPPED');
            playSound('start');
            
            const doneTimer = setTimeout(() => {
              setWheelState('DONE');
            }, 3000);
            return () => clearTimeout(doneTimer);
          }, 4000);
          
          return () => clearTimeout(stopTimer);
        } else {
          setWheelState('DONE');
        }
      } else if (room.calledNumbers.length > 0) {
        setWheelState('DONE');
      }
    }
  }, [room?.gameState, room?.calledNumbers.length, room?.startTime, wheelState]);

  const handleTileTap = async (num: number) => {
    if (room?.gameState !== 'playing') return;
    if (room.currentTurnUserId !== user?.uid) return;
    if (room.calledNumbers.includes(num)) return;
    
    playSound('tile');
    
    // Sort players by joinedAt to keep a consistent order
    const sortedPlayers = [...players].sort((a, b) => {
      const aTime = a.joinedAt?.toMillis ? a.joinedAt.toMillis() : a.joinedAt;
      const bTime = b.joinedAt?.toMillis ? b.joinedAt.toMillis() : b.joinedAt;
      return (aTime || 0) - (bTime || 0);
    });
    
    const currentIndex = sortedPlayers.findIndex(p => p.userId === user?.uid);
    const nextPlayerIndex = (currentIndex + 1) % sortedPlayers.length;
    const nextPlayerId = sortedPlayers[nextPlayerIndex].userId;

    await updateDoc(doc(db, 'rooms', roomId), {
      calledNumbers: [...room.calledNumbers, num],
      lastCalledTime: serverTimestamp(),
      currentTurnUserId: nextPlayerId
    });
  };


  if (!room || !me) return <div className="h-screen flex items-center justify-center font-display font-black text-2xl animate-pulse text-white">SYNCING...</div>;

  const myMarkedArray = me.board.map(n => room.calledNumbers.includes(n));
  const { completedIndices } = calculateBangs(myMarkedArray);

  if (room.gameState === 'playing' && (wheelState === 'SPINNING' || wheelState === 'STOPPED')) {
    const SECTORS = Math.max(2, players.length);
    const angle = 360 / SECTORS;
    const colorsList = ['#EC4899', '#3B82F6', '#2DD4BF', '#6366F1', '#8B5CF6', '#F59E0B'];
    
    // Sort consistently so everyone sees same wheel layout
    const sortedPlayersForWheel = [...players].sort((a,b) => a.userId.localeCompare(b.userId));
    const winnerIndex = sortedPlayersForWheel.findIndex(p => p.userId === room.currentTurnUserId);
    const targetIndex = winnerIndex >= 0 ? winnerIndex : 0;
    
    const sliceCenter = targetIndex * angle + (angle / 2);
    // Spin 5 full times (1800deg) + the offset required to bring the target slice to top (360 - sliceCenter)
    const finalRotation = 1800 + (360 - sliceCenter);

    const gradientStops = sortedPlayersForWheel.map((_, i) => `${colorsList[i % colorsList.length]} ${i * angle}deg ${(i + 1) * angle}deg`).join(', ');

    return (
      <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-3xl font-display font-black text-white mb-10 drop-shadow-lg tracking-widest uppercase">
          {wheelState === 'SPINNING' ? 'Selecting First Player...' : 'First Turn!'}
        </h2>
        
        <div className="relative w-72 h-72 md:w-96 md:h-96">
          {/* Pointer */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[30px] border-t-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]" />
          
          <motion.div 
            initial={{ rotate: 0 }}
            animate={{ rotate: wheelState === 'SPINNING' || wheelState === 'STOPPED' ? finalRotation : 0 }}
            transition={{ duration: 4, ease: [0.15, 0.85, 0.3, 1] }} // smooth deceleration
            className="w-full h-full rounded-full border-8 border-white shadow-2xl relative overflow-hidden"
            style={{ background: `conic-gradient(${gradientStops})` }}
          >
            {sortedPlayersForWheel.map((p, i) => {
              const textRotation = i * angle + (angle / 2);
              return (
                <div 
                  key={p.userId} 
                  className="absolute inset-0 flex items-start justify-center pt-8 md:pt-10 pointer-events-none"
                  style={{ transform: `rotate(${textRotation}deg)` }}
                >
                  <span className="font-display font-black text-white uppercase text-base md:text-xl drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] flex flex-col items-center">
                    {p.name.substring(0, 10)}
                  </span>
                </div>
              );
            })}
          </motion.div>
        </div>

        <AnimatePresence>
          {wheelState === 'STOPPED' && (
            <motion.div 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mt-12 glass-panel px-8 py-4 rounded-[2em] border-2 border-white/50"
            >
              <h3 className="text-4xl font-display font-black text-calm-teal text-outline">
                {sortedPlayersForWheel[targetIndex]?.name} GOES FIRST!
              </h3>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (room.gameState === 'setup') {
    return (
      <div className="h-screen flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-4xl font-display font-black mb-4 uppercase tracking-tighter">PREPARING...</h2>
        <div className="animate-spin text-calm-teal"><CircleDashed size={48} /></div>
      </div>
    );
  }

  if (room.gameState === 'finished') {
    const isWinner = room.winnerId === user?.uid;
    const winnerName = players.find(p => p.userId === room.winnerId)?.name || 'Someone';
    
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-calm-gradient text-white relative overflow-hidden p-6 text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="z-10 glass-panel p-8 md:p-12 rounded-[40px] shadow-2xl flex flex-col items-center border-[4px] md:border-[6px] w-full max-w-sm"
        >
          <div className={cn(
            "text-6xl md:text-8xl font-display font-black mb-2 tracking-tighter text-outline italic",
            isWinner ? "text-calm-teal" : "text-calm-pink"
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
    <div className="h-screen flex flex-col bg-calm-gradient relative overflow-hidden items-center justify-between pb-4 md:pb-10 font-sans text-white">
      
      {/* Header Stats */}
      <div className="w-full max-w-4xl px-4 md:px-6 py-2 md:py-4 flex justify-between items-center z-10">
        <Button variant="ghost" size="sm" onClick={onBack} className="p-2 glass-panel rounded-xl mr-2">
          <ArrowLeft className="w-5 h-5 text-white" />
        </Button>
        <div className="flex flex-1 items-center justify-between glass-panel rounded-2xl p-2 px-4 z-20 shadow-lg border-2 border-white/20 relative">
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-calm-pink border-2 border-white flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-display font-bold leading-none">YOU</span>
              <div className="flex gap-1 mt-0.5">
               {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className={cn("w-2 h-2 rounded-[2px] border", i < me.bangCount ? "bg-calm-pink border-white animate-pulse" : "bg-black/10 border-white/10")} />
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
                     <div key={i} className={cn("w-1.5 h-1.5 rounded-[1px] border", i < opp.bangCount ? "bg-calm-indigo border-white" : "bg-black/20 border-white/10")} />
                   ))}
                 </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      <div className="flex-1 w-full max-w-[450px] flex flex-col items-center justify-center px-4 relative z-10 gap-4 md:gap-6">
        
        {/* Turn Status */}
        <div className="glass-panel px-4 md:px-6 py-2 rounded-2xl shadow-lg border-2 border-white/50 backdrop-blur-md flex items-center gap-3">
          <span className="font-display font-bold text-base md:text-lg text-white uppercase drop-shadow-md">
            {room.currentTurnUserId === user?.uid ? "Your Turn" : `${players.find(p => p.userId === room.currentTurnUserId)?.name || 'Waiting'}'s Turn`}
          </span>
        </div>

        {/* Caller Status */}
        <div className="glass-panel px-4 md:px-6 py-2 rounded-2xl shadow-lg border-2 border-white/50 backdrop-blur-md flex items-center gap-3">
          <span className="font-display font-bold text-xs text-white/60 uppercase">Called</span>
          <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-xl shadow-inner flex items-center justify-center border-b-4 border-black/10">
            <AnimatePresence mode="popLayout">
              {room.calledNumbers.length > 0 && (
                <motion.span
                  key={room.calledNumbers[room.calledNumbers.length - 1]}
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1.2, rotate: 0 }}
                  className="font-display font-black text-3xl md:text-5xl text-calm-indigo"
                >
                  {room.calledNumbers[room.calledNumbers.length - 1]}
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
                  onClick={() => handleTileTap(num)}
                  className={cn(
                    "aspect-square rounded-[12px] md:rounded-[16px] font-display font-bold text-xl md:text-2xl flex items-center justify-center transition-all relative overflow-hidden group active:scale-95",
                    isMarked ? "tile-marked opacity-95 scale-[1.02] shadow-lg" : "tile-base cursor-pointer",
                    !isMarked && room.currentTurnUserId === user?.uid ? "hover:scale-105 hover:brightness-110" : ""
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
                        completedIndices.has(idx) ? "border-calm-teal animate-pulse" : "border-calm-blue"
                      )} />
                      <div className={cn(
                        "w-[120%] h-1 md:h-2 rotate-[-45deg] rounded-full shadow-sm",
                        completedIndices.has(idx) ? "bg-calm-teal" : "bg-calm-blue"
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

      <AnimatePresence>
        {me.bangCount >= 5 && room.gameState === 'playing' && (
          <motion.div 
            initial={{ y: 150 }}
            animate={{ y: 0 }}
            exit={{ y: 150 }}
            className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center p-8 bg-gradient-to-t from-black/80 to-transparent pointer-events-none"
          >
            <motion.button
              onPointerDown={handleFinalPress}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              whileTap={{ scale: 0.9 }}
              className="pointer-events-auto w-48 h-48 md:w-64 md:h-64 rounded-full btn-glossy flex items-center justify-center text-4xl md:text-6xl font-display font-black text-white text-outline shadow-[0_0_50px_rgba(255,100,200,0.5)] animate-pulse-glow border-8 border-white"
            >
              BANG!
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
