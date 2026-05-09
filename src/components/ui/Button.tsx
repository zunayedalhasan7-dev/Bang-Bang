import * as React from 'react';
import { cn } from '@/lib/utils';
import { motion, HTMLMotionProps } from 'motion/react';

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: 'primary' | 'secondary' | 'glossy' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  soundType?: 'tap' | 'start' | 'tile' | 'none';
}

const playSound = (type: 'tap' | 'start' | 'tile') => {
  try {
    let src = '/tap.mp3';
    if (type === 'start') src = '/start_tap.mp3';
    if (type === 'tile') src = '/tile_tap.mp3';
    
    const audio = new Audio(src);
    audio.volume = 0.5;
    audio.play().catch(() => {});
    
    // Add light haptic if available
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate(10);
    }
  } catch (e) {}
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', soundType = 'tap', children, onClick, ...props }, ref) => {
    
    const baseStyles = "relative font-display font-bold rounded-2xl flex items-center justify-center transition-all z-10 tracking-wide";
    
    const variants = {
      primary: "bg-white/20 text-white border-2 border-white/40 hover:bg-white/30 backdrop-blur-sm",
      secondary: "bg-candy-pink text-white border-2 border-white hover:brightness-110 shadow-md",
      glossy: "btn-glossy text-2xl uppercase",
      ghost: "text-white/80 hover:text-white hover:bg-white/10"
    };

    const sizes = {
      sm: "px-4 py-2 text-sm",
      md: "px-6 py-3 text-base",
      lg: "px-8 py-4 text-xl",
      xl: "px-12 py-6 text-3xl"
    };

    const handleClick = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
      if (soundType !== 'none') {
        playSound(soundType);
      }
      if (onClick) {
        onClick(e);
      }
    };

    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        onClick={handleClick}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

