import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth, useRoom } from '@/lib/firebaseHooks';
import { db } from '@/lib/firebase';
import { doc, setDoc, updateDoc, serverTimestamp, collection, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Users, Check, X, Copy, Clock } from 'lucide-react';
import { generateRandomBoard } from '@/lib/gameLogic';
import { cn } from '@/lib/utils';

import { playSound } from '@/lib/sound';

interface Props {
  roomId: string | null;
  onBack: () => void;
  onRoomCreated: (id: string) => void;
  onGameStarted: (roomId: string) => void;
}

export function RoomSetupScreen({ roomId, onBack, onRoomCreated, onGameStarted }: Props) {
  const { user } = useAuth();
  const { room, players, error } = useRoom(roomId);
  const [creating, setCreating] = useState(false);
  const [board, setBoard] = useState<number[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(120);

  // Timer logic
  useEffect(() => {
    if (!roomId || room?.gameState !== 'setup') return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [roomId, room?.gameState]);

  useEffect(() => {
    if (board.length === 0) {
      setBoard(generateRandomBoard());
    }
  }, [board.length]);

  // When room state changes to playing, transition to game
  useEffect(() => {
    if (room?.gameState === 'playing' && roomId) {
      onGameStarted(roomId);
    }
  }, [room?.gameState, roomId, onGameStarted]);

  const [maxPlayers, setMaxPlayers] = useState(2);

  const handleCreateRoom = async () => {
    if (!user) return;
    setCreating(true);
    try {
      const newRoomRef = doc(collection(db, 'rooms'));
      
      // Step 1: Create room
      await setDoc(newRoomRef, {
        hostId: user.uid,
        gameState: 'setup',
        maxPlayers: maxPlayers,
        createdAt: serverTimestamp(),
        calledNumbers: []
      });

      // Step 2: Join room
      await setDoc(doc(db, 'rooms', newRoomRef.id, 'players', user.uid), {
        userId: user.uid,
        name: `Player_${user.uid.substring(0, 4)}`,
        ready: false,
        board: generateRandomBoard(),
        bangCount: 0,
        joinedAt: serverTimestamp()
      });

      onRoomCreated(newRoomRef.id);
    } catch (err) {
      console.error(err);
      alert('Failed to create room. See console.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!user || !joinCode) return;
    try {
      const roomSnap = await getDoc(doc(db, 'rooms', joinCode));
      if (!roomSnap.exists()) {
        alert('Room not found! Check the code.');
        return;
      }
      
      // Create player doc
      await setDoc(doc(db, 'rooms', joinCode, 'players', user.uid), {
        userId: user.uid,
        name: `Player_${user.uid.substring(0, 4)}`,
        ready: false,
        board: generateRandomBoard(),
        bangCount: 0,
        joinedAt: serverTimestamp()
      });
      onRoomCreated(joinCode); // Navigates to that room ID
    } catch (err) {
      console.error(err);
      alert('Failed to join room. It might be full or private.');
    }
  };

  const handleTileClick = (idx: number) => {
    if (me?.ready) return;
    playSound('tile');
    
    if (selectedIdx === null) {
      setSelectedIdx(idx);
    } else {
      const newBoard = [...board];
      [newBoard[selectedIdx], newBoard[idx]] = [newBoard[idx], newBoard[selectedIdx]];
      setBoard(newBoard);
      setSelectedIdx(null);
    }
  };

  const handleShuffle = () => {
    playSound('tile');
    setBoard(generateRandomBoard());
  };

  const handleToggleReady = async () => {
    if (!user || !roomId) return;
    const me = players.find(p => p.userId === user.uid);
    if (!me) return;
    playSound('tap');
    await updateDoc(doc(db, 'rooms', roomId, 'players', user.uid), {
      ready: !me.ready,
      board: board // save current board layout
    });
  };

  const handleStartGame = async () => {
    if (!roomId) return;
    playSound('start');
    const randomPlayer = players[Math.floor(Math.random() * players.length)];
    await updateDoc(doc(db, 'rooms', roomId), {
      gameState: 'playing',
      startTime: serverTimestamp(),
      currentTurnUserId: randomPlayer.userId
    });
  };

  if (!user) return <div className="text-white text-center mt-20">Authenticating...</div>;

  if (!roomId) {
    // Mode Selection: Create or Join
    return (
      <div className="min-h-screen bg-calm-gradient text-white p-6 flex flex-col items-center justify-center">
        <Button variant="ghost" onClick={onBack} className="absolute top-4 left-4"><ArrowLeft className="w-6 h-6"/></Button>
        <div className="glass-panel p-8 rounded-[32px] w-full max-w-sm flex flex-col gap-6 shadow-2xl">
          <h2 className="text-3xl font-display font-black text-center text-outline text-calm-teal">MULTIPLAYER</h2>
          
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold uppercase opacity-60">Players: {maxPlayers}</label>
            <div className="flex gap-2">
              {[2, 3, 4, 5, 6].map(num => (
                <button 
                  key={num}
                  onClick={() => setMaxPlayers(num)}
                  className={cn(
                    "flex-1 py-3 rounded-xl font-bold transition-all",
                    maxPlayers === num ? "bg-calm-pink text-white scale-105" : "bg-white/10 text-white/60"
                  )}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <Button variant="glossy" size="lg" className="w-full text-xl" onClick={handleCreateRoom} disabled={creating}>
            Create Match
          </Button>
          <div className="relative flex items-center justify-center">
            <hr className="w-full border-white/20" />
            <span className="absolute bg-calm-indigo px-2 text-xs font-bold uppercase tracking-wider rounded">OR</span>
          </div>
          <div className="flex flex-col gap-3">
            <input 
              type="text" 
              placeholder="Enter Room Code" 
              className="bg-white/10 border-2 border-white/30 rounded-xl px-4 py-3 text-center text-xl font-bold uppercase tracking-widest placeholder:text-white/40 focus:outline-none focus:border-white transition-colors"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.toUpperCase())}
            />
            <Button variant="primary" size="lg" className="w-full" onClick={handleJoinRoom} disabled={!joinCode}>
              Join Match
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Inside a Room
  if (error) {
    return <div className="text-white p-10">Error: {error} <Button onClick={onBack}>Back</Button></div>;
  }

  if (!room) return <div className="text-white p-10">Loading room...</div>;

  const me = players.find(p => p.userId === user.uid);
  const allReady = players.length >= 2 && players.every(p => p.ready);
  const isHost = room.hostId === user.uid;

  return (
    <div className="min-h-screen bg-calm-gradient text-white flex flex-col p-4 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="w-6 h-6"/></Button>
        <div className="glass-panel px-4 py-2 rounded-full flex items-center gap-2 font-display font-bold">
          <span>Room: {roomId}</span>
          <Button variant="ghost" size="sm" className="p-1 h-auto" onClick={() => navigator.clipboard.writeText(roomId || '')}><Copy className="w-4 h-4"/></Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 max-w-4xl mx-auto w-full">
        {/* Left: Setup Board */}
        <div className="flex-1 glass-panel p-6 rounded-[32px] flex flex-col items-center">
          <h3 className="text-xl font-display font-bold mb-1">SETUP BOARD</h3>
          <div className="flex items-center gap-2 mb-4">
            <span className={cn(
              "px-3 py-1 rounded-full text-sm font-black tracking-widest",
              timeLeft < 20 ? "bg-calm-pink text-white animate-pulse" : "bg-black/20 text-white/50"
            )}>
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </span>
          </div>
          <p className="text-[10px] uppercase font-black tracking-[0.2em] opacity-40 mb-6 text-center">Tap two numbers to swap them</p>
          
          <div className="grid grid-cols-5 gap-1.5 w-full max-w-[300px] mb-6">
            {board.map((num, i) => (
              <motion.div 
                key={i} 
                whileTap={{ scale: 0.9 }}
                onClick={() => handleTileClick(i)}
                className={cn(
                  "aspect-square border-b-4 rounded-xl flex items-center justify-center font-display font-black text-xl transition-all cursor-pointer",
                  selectedIdx === i ? "bg-calm-teal border-calm-teal text-white scale-110 z-20 shadow-xl" : "bg-white/10 border-white/10 text-white/90"
                )}
              >
                {num}
              </motion.div>
            ))}
          </div>

          <div className="flex gap-4 w-full max-w-[300px]">
            <Button variant="primary" className="flex-1" onClick={handleShuffle} disabled={me?.ready}>
              Shuffle
            </Button>
          </div>
        </div>

        {/* Right: Players & Status */}
        <div className="w-full md:w-72 flex flex-col gap-4">
          <div className="glass-panel p-6 rounded-[32px]">
            <h3 className="text-xl font-display font-bold mb-4 flex items-center justify-between">
              PLAYERS 
              <span className="text-sm opacity-70 bg-white/10 px-2 rounded-full">{players.length}/{room.maxPlayers}</span>
            </h3>
            <div className="flex flex-col gap-3">
              {players.map(p => (
                <div key={p.userId} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
                  <span className="font-bold">{p.userId === user.uid ? 'You' : p.name}</span>
                  {p.ready ? (
                    <Check className="w-5 h-5 text-green-400" />
                  ) : (
                    <X className="w-5 h-5 text-white/30" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel p-6 rounded-[32px] flex flex-col gap-4 mt-auto">
            <Button 
              variant={me?.ready ? "primary" : "glossy"} 
              size="lg" 
              className="w-full" 
              onClick={handleToggleReady}
            >
              {me?.ready ? "UNREADY" : "READY"}
            </Button>

            {isHost && (
              <Button 
                variant="secondary" 
                size="lg" 
                className="w-full"
                disabled={!allReady}
                onClick={handleStartGame}
              >
                START GAME
              </Button>
            )}
            {!isHost && (
              <p className="text-center text-sm opacity-70 mt-2 font-bold uppercase">
                {allReady ? "Waiting for host..." : "Waiting for players..."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
