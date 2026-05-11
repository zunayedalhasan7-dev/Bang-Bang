
let globalMuted = false;

export const setSoundMuted = (muted: boolean) => {
  globalMuted = muted;
};

let audioCtx: AudioContext | null = null;

export const playSound = (type: 'tap' | 'start' | 'tile' | 'win' | 'lose') => {
  if (globalMuted) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;
    
    if (type === 'tap') {
      // Soft gentle tap (like a bubble pop)
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(600, now);
      oscillator.frequency.exponentialRampToValueAtTime(400, now + 0.1);
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      oscillator.start(now);
      oscillator.stop(now + 0.1);
    } else if (type === 'tile') {
      // Pleasant marimba/bell tone
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(523.25, now); // C5
      oscillator.frequency.exponentialRampToValueAtTime(261.63, now + 0.3);
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
    } else if (type === 'start') {
      // Soft ethereal chime for start
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440, now); // A4
      oscillator.frequency.linearRampToValueAtTime(659.25, now + 0.2); // E5
      oscillator.frequency.linearRampToValueAtTime(880, now + 0.4); // A5
      gainNode.gain.setValueAtTime(0.0, now);
      gainNode.gain.linearRampToValueAtTime(0.2, now + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      oscillator.start(now);
      oscillator.stop(now + 0.6);
    } else if (type === 'win') {
      const melody = [
        { f: 523.25, d: 0.15 }, // C5
        { f: 659.25, d: 0.15 }, // E5
        { f: 783.99, d: 0.15 }, // G5
        { f: 1046.50, d: 0.6 }  // C6
      ];
      let t = now;
      melody.forEach((note) => {
        const osc = audioCtx!.createOscillator();
        const gain = audioCtx!.createGain();
        osc.connect(gain);
        gain.connect(audioCtx!.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, t);
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.3, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);
        
        osc.start(t);
        osc.stop(t + note.d);
        t += note.d;
      });
      oscillator.disconnect();
      return;
    } else if (type === 'lose') {
      const melody = [
        { f: 392.00, d: 0.3 }, // G4
        { f: 369.99, d: 0.3 }, // Gb4
        { f: 349.23, d: 0.3 }, // F4
        { f: 329.63, d: 0.8 }  // E4
      ];
      let t = now;
      melody.forEach((note) => {
        const osc = audioCtx!.createOscillator();
        const gain = audioCtx!.createGain();
        osc.connect(gain);
        gain.connect(audioCtx!.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(note.f, t);
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);
        
        osc.start(t);
        osc.stop(t + note.d);
        t += note.d;
      });
      oscillator.disconnect();
      return;
    }

    // Add light haptic if available
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate(10);
    }
  } catch (e) {
    console.error("Sound error:", e);
  }
};

