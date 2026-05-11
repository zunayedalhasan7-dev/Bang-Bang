import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { generateRandomBoard, calculateBangs } from '@/lib/gameLogic';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { ArrowLeft, User, Bot, CircleDashed } from 'lucide-react';

interface Props {
  onBack: () => void;
}

type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
type Phase = 'DIFFICULTY_SELECT' | 'STARTING' | 'REACTION_WAITING' | 'REACTION_READY' | 'PLAYING' | 'RESULTS';

export function GameScreen({ onBack }: Props) {
  const [phase, setPhase] = useState<Phase>('DIFFICULTY_SELECT');
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  
  // Game State
  const [playerBoard] = useState(generateRandomBoard());
  const [aiBoard] = useState(generateRandomBoard());
  
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [currentTurn, setCurrentTurn] = useState<'PLAYER' | 'AI' | null>(null);

  const [playerBangs, setPlayerBangs] = useState(0);
  const [playerCompleted, setPlayerCompleted] = useState<Set<number>>(new Set());
  const [aiBangs, setAiBangs] = useState(0);
  const [aiCompleted, setAiCompleted] = useState<Set<number>>(new Set());

  const [winner, setWinner] = useState<'PLAYER' | 'AI' | null>(null);

  // Refs for timing
  const aiReactionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reactionStartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const aiFirstTurnReactionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const TARGET_BANGS = 5;

  // First Turn Reaction System
  useEffect(() => {
    if (phase === 'STARTING') {
      const waitTime = Math.random() * 2000 + 1000; // 1-3 seconds
      reactionStartTimeoutRef.current = setTimeout(() => {
        setPhase('REACTION_WAITING');
        const readyDelay = Math.random() * 2000 + 1000;
        setTimeout(() => setPhase('REACTION_READY'), readyDelay);
      }, waitTime);
    }
  }, [phase]);

  // AI First Turn Reaction
  useEffect(() => {
    if (phase === 'REACTION_READY') {
      let baseMin = 400;
      let baseMax = 800;
      if (difficulty === 'EASY') { baseMin = 800; baseMax = 1500; }
      if (difficulty === 'HARD') { baseMin = 250; baseMax = 500; }

      const aiReactionTime = Math.random() * (baseMax - baseMin) + baseMin; 
      aiFirstTurnReactionTimeoutRef.current = setTimeout(() => {
        if (currentTurn === null) {
          setCurrentTurn('AI');
          setPhase('PLAYING');
        }
      }, aiReactionTime);
    }
    return () => {
      if (aiFirstTurnReactionTimeoutRef.current) clearTimeout(aiFirstTurnReactionTimeoutRef.current);
    }
  }, [phase, difficulty, currentTurn]);

  const handleFirstTurnPlayerPress = () => {
    if (phase === 'REACTION_READY' && currentTurn === null) {
      playSound('start');
      setCurrentTurn('PLAYER');
      setPhase('PLAYING');
    }
  };

  // AI Turn Logic
  useEffect(() => {
    if (phase !== 'PLAYING' || currentTurn !== 'AI') return;

    // Simple AI: pick a random unmarked number on its own board
    const unmarkedNumbers = aiBoard.filter(n => !selectedNumbers.includes(n));
    if (unmarkedNumbers.length === 0) return;

    const delay = Math.random() * 1000 + 800; // 0.8 - 1.8s delay
    const to = setTimeout(() => {
      if (phase !== 'PLAYING') return;
      const randomPicked = unmarkedNumbers[Math.floor(Math.random() * unmarkedNumbers.length)];
      setSelectedNumbers(prev => [...prev, randomPicked]);
      setCurrentTurn('PLAYER');
    }, delay);

    return () => clearTimeout(to);
  }, [currentTurn, phase, aiBoard, selectedNumbers]);

  // Calculate Bangs
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const playerMarked = playerBoard.map(n => selectedNumbers.includes(n));
    const aiMarked = aiBoard.map(n => selectedNumbers.includes(n));

    const { count: newPlayerBangs, completedIndices: newPlayerComp } = calculateBangs(playerMarked);
    const { count: newAiBangs, completedIndices: newAiComp } = calculateBangs(aiMarked);
    
    setPlayerBangs(newPlayerBangs);
    setPlayerCompleted(newPlayerComp);
    setAiBangs(newAiBangs);
    setAiCompleted(newAiComp);

    // AI Final Bang Reaction
    if (newAiBangs >= TARGET_BANGS && !aiReactionTimeoutRef.current) {
      let baseMin = 400;
      let baseMax = 800;
      if (difficulty === 'EASY') { baseMin = 800; baseMax = 1500; }
      if (difficulty === 'HARD') { baseMin = 200; baseMax = 500; }

      const aiReactionTime = Math.random() * (baseMax - baseMin) + baseMin; 
      aiReactionTimeoutRef.current = setTimeout(() => {
        handleFinalPress('AI');
      }, aiReactionTime);
    }
  }, [selectedNumbers, phase, playerBoard, aiBoard, difficulty]);

  useEffect(() => {
    return () => {
      if (aiReactionTimeoutRef.current) clearTimeout(aiReactionTimeoutRef.current);
      if (reactionStartTimeoutRef.current) clearTimeout(reactionStartTimeoutRef.current);
    }
  }, []);

  useEffect(() => {
    if (phase === 'RESULTS') {
      if (winner === 'PLAYER') {
        playSound('win');
      } else if (winner === 'AI') {
        playSound('lose');
      }
    }
  }, [phase, winner]);

  const handlePlayerMark = (num: number) => {
    if (phase !== 'PLAYING' || currentTurn !== 'PLAYER') return;
    if (selectedNumbers.includes(num)) return; // already selected
    
    playSound('tile');
    setSelectedNumbers(prev => [...prev, num]);
    setCurrentTurn('AI');
  };

  const handleFinalPress = (actor: 'PLAYER' | 'AI') => {
    if (phase !== 'PLAYING') return;
    if (actor === 'PLAYER' && playerBangs < TARGET_BANGS) return;
    if (actor === 'AI' && aiBangs < TARGET_BANGS) return;

    if (actor === 'PLAYER') {
      playSound('start');
    }
    setWinner(actor);
    setPhase('RESULTS');
  };

  if (phase === 'DIFFICULTY_SELECT') {
    return (
      <div className="h-screen flex items-center justify-center bg-calm-gradient text-white p-6">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-panel p-8 rounded-[40px] w-full max-w-xs flex flex-col items-center gap-6 shadow-2xl border-4 border-white/20"
        >
          <Bot className="w-16 h-16 text-calm-teal drop-shadow-lg" />
          <h2 className="text-3xl font-display font-black text-outline">BOT DIFFICULTY</h2>
          <div className="flex flex-col gap-3 w-full">
            {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map(d => (
              <Button 
                key={d}
                variant={difficulty === d ? "glossy" : "primary"}
                className={cn("w-full transition-all", difficulty === d ? "scale-105" : "opacity-70")}
                onClick={() => setDifficulty(d)}
              >
                {d}
              </Button>
            ))}
          </div>
          <Button variant="secondary" size="lg" className="w-full mt-4" onClick={() => setPhase('STARTING')}>
            START
          </Button>
        </motion.div>
      </div>
    );
  }
  if (phase === 'STARTING' || phase === 'REACTION_WAITING' || phase === 'REACTION_READY') {
    return (
      <div className="h-screen flex items-center justify-center bg-calm-gradient text-white relative overflow-hidden">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center z-10 glass-panel p-12 rounded-[40px] shadow-2xl flex flex-col items-center"
        >
          {phase === 'STARTING' ? (
            <>
              <CircleDashed className="w-16 h-16 animate-spin text-calm-teal mb-6 drop-shadow-md" />
              <h2 className="text-3xl md:text-5xl font-display font-black mb-8 text-white drop-shadow-md uppercase tracking-tighter">PREPARING...</h2>
            </>
          ) : (
            <div className={cn(
               "w-48 h-48 md:w-64 md:h-64 rounded-full flex items-center justify-center font-display font-black text-4xl md:text-6xl text-white cursor-pointer shadow-2xl transition-all",
               phase === 'REACTION_READY' ? "bg-calm-teal animate-pulse-glow" : "bg-white/20"
            )} onPointerDown={handleFirstTurnPlayerPress}>
              {phase === 'REACTION_WAITING' ? "WAIT..." : "BANG!"}
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  if (phase === 'RESULTS') {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-calm-gradient text-white relative overflow-hidden">
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center z-10 glass-panel p-12 rounded-[40px] border-4 border-white shadow-2xl flex flex-col items-center"
        >
          <h1 className={cn(
            "text-6xl md:text-8xl font-display font-black mb-4 tracking-tighter text-outline",
            winner === 'PLAYER' ? "text-calm-teal" : "text-calm-pink"
          )}>
            {winner === 'PLAYER' ? 'YOU WIN!' : 'AI WINS!'}
          </h1>
          <p className="text-xl md:text-3xl font-bold uppercase tracking-wide opacity-90 mb-12 drop-shadow-sm font-sans">
            Player: {playerBangs} <span className="opacity-50 mx-2">/</span> AI: {aiBangs}
          </p>
          <div className="flex gap-4 justify-center">
            <Button variant="glossy" onClick={onBack} size="lg" className="px-8 shadow-xl">Return to Menu</Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Active Game (PLAYING or FINAL_BANG)
  return (
    <div className="h-screen flex flex-col bg-calm-gradient relative overflow-hidden items-center justify-between pb-4 md:pb-10 font-sans text-white">
      
      {/* Header Stats */}
      <div className="w-full max-w-4xl px-4 md:px-6 py-2 md:py-4 flex justify-between items-center z-10">
        <Button variant="ghost" size="sm" onClick={onBack} className="p-2 glass-panel rounded-xl mr-2 flex-shrink-0">
          <ArrowLeft className="w-5 h-5 text-white" />
        </Button>
        <div className="flex flex-1 items-center justify-between glass-panel rounded-2xl p-2 px-4 z-20 shadow-lg border-2 border-white/20 relative">
          
          {/* Turn indicator glow */}
          {currentTurn === 'PLAYER' && <div className="absolute left-0 bottom-0 top-0 w-1/2 bg-white/10 rounded-l-2xl -z-10" />}
          {currentTurn === 'AI' && <div className="absolute right-0 bottom-0 top-0 w-1/2 bg-white/10 rounded-r-2xl -z-10" />}

          {/* Player stats */}
          <div className={cn("flex items-center gap-2 transition-opacity", currentTurn === 'PLAYER' ? "opacity-100" : "opacity-60")}>
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-calm-pink border-2 border-white flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-white" />
            </div>
            <span className="text-[10px] md:text-sm font-display font-bold tracking-wide">YOU</span>
          </div>

          <div className="flex flex-col items-center mx-2 overflow-hidden">
             <div className="text-[8px] md:text-xs uppercase tracking-wider text-white/70 mb-0.5 font-bold">BANGS</div>
             <div className="flex gap-1">
               {Array.from({ length: TARGET_BANGS }).map((_, i) => (
                  <div key={i} className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full border border-white/40 shadow-sm", i < Math.max(playerBangs, aiBangs) ? (playerBangs >= aiBangs ? "bg-calm-pink border-white" : "bg-calm-indigo border-white") : "bg-black/10")} />
               ))}
             </div>
          </div>

          {/* AI stats */}
          <div className={cn("flex items-center gap-2 transition-opacity", currentTurn === 'AI' ? "opacity-100" : "opacity-60")}>
            <span className="text-[10px] md:text-sm font-display font-bold tracking-wide">BOT</span>
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-calm-indigo border-2 border-white flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 w-full max-w-[450px] flex flex-col items-center justify-center px-4 relative z-10 gap-4 md:gap-6">
        
        {/* Turn Status and Caller Status container */}
        <div className="flex w-full items-center justify-between gap-2">
          {/* Turn Status */}
          <div className="glass-panel px-4 md:px-6 py-2 rounded-2xl shadow-lg border-2 border-white/50 backdrop-blur-md flex flex-1 justify-center items-center">
            <span className="font-display font-bold text-base md:text-lg text-white transform -translate-y-px drop-shadow-md uppercase tracking-tight">
              {currentTurn === 'PLAYER' ? "Your Turn" : "Thinking..."}
            </span>
          </div>

          {/* Caller Status */}
          <div className="glass-panel px-4 py-2 rounded-2xl shadow-lg border-2 border-white/50 backdrop-blur-md flex items-center gap-3">
            <span className="font-display font-bold text-xs text-white/60 uppercase">Called</span>
            <div className="w-10 h-10 md:w-12 md:h-12 bg-white rounded-xl shadow-inner flex items-center justify-center border-b-4 border-black/10">
              <AnimatePresence mode="popLayout">
                {selectedNumbers.length > 0 && (
                  <motion.span
                    key={selectedNumbers[selectedNumbers.length - 1]}
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1.2, rotate: 0 }}
                    className="font-display font-black text-2xl md:text-3xl text-calm-indigo"
                  >
                    {selectedNumbers[selectedNumbers.length - 1]}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Player Board */}
        <div className="w-full glass-panel p-3 md:p-6 rounded-[24px] md:rounded-[32px] shadow-2xl relative overflow-hidden ring-4 ring-white/5">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />
          
          <div className="grid grid-cols-5 gap-1.5 md:gap-3 w-full relative z-10">
            {playerBoard.map((num, idx) => {
              const isMarked = selectedNumbers.includes(num);
              return (
                <motion.button
                  key={idx}
                  whileTap={!isMarked && currentTurn === 'PLAYER' ? { scale: 0.95 } : undefined}
                  onClick={() => handlePlayerMark(num)}
                  disabled={isMarked || currentTurn !== 'PLAYER'}
                  className={cn(
                    "aspect-square rounded-[12px] md:rounded-[16px] font-display font-bold text-xl md:text-3xl flex items-center justify-center transition-all duration-200 relative overflow-hidden active:scale-95",
                    isMarked ? "tile-marked opacity-95 scale-[1.02]" : "tile-base hover:brightness-105 active:brightness-95",
                    !isMarked && currentTurn === 'PLAYER' ? "cursor-pointer" : ""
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
                        playerCompleted.has(idx) ? "border-calm-teal animate-pulse" : "border-calm-blue"
                      )} />
                      <div className={cn(
                        "w-[120%] h-1 md:h-2 rotate-[-45deg] rounded-full shadow-sm",
                        playerCompleted.has(idx) ? "bg-calm-teal" : "bg-calm-blue"
                      )} />
                    </motion.div>
                  )}
                  <span className={cn("relative z-10 text-outline leading-none", isMarked ? "text-white/50" : "text-white")}>{num}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Opponent Mini Board Viewer */}
        <div className="w-full glass-panel px-4 py-2 flex flex-col items-center rounded-2xl shadow-inner bg-black/20">
          <span className="text-[10px] uppercase font-bold text-white/40 mb-1 tracking-widest font-sans">BOT's Strategy</span>
          <div className="grid grid-cols-5 gap-1">
            {aiBoard.map((n, i) => {
              const aiMarked = selectedNumbers.includes(n);
              return (
                <div key={i} className={cn(
                  "w-5 h-5 md:w-8 md:h-8 rounded-md flex items-center justify-center text-[8px] md:text-[10px] font-bold border-b transition-all",
                  aiMarked ? "bg-calm-indigo/80 border-calm-indigo text-white shadow-inner" : "bg-white/10 border-white/5 text-transparent"
                )}>
                  {aiMarked ? n : '?'}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Final Bang Overlay */}
      <AnimatePresence>
        {playerBangs >= 5 && phase === 'PLAYING' && (
          <motion.div 
            initial={{ y: 150 }}
            animate={{ y: 0 }}
            exit={{ y: 150 }}
            className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center p-8 bg-gradient-to-t from-black/80 to-transparent pointer-events-none"
          >
            <motion.button
              onPointerDown={() => handleFinalPress('PLAYER')}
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
