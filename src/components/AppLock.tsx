import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Fingerprint, Delete, ScanFace } from 'lucide-react';

interface AppLockProps {
  onUnlock: () => void;
}

export function AppLock({ onUnlock }: AppLockProps) {
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState(false);
  const CORRECT_PIN = '2718';

  const handleNumberClick = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      
      if (newPin.length === 4) {
        if (newPin === CORRECT_PIN) {
          setTimeout(() => {
            sessionStorage.setItem('app_unlocked', 'true');
            onUnlock();
          }, 300);
        } else {
          setError(true);
          setTimeout(() => {
            setPin('');
            setError(false);
          }, 600);
        }
      }
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleNumberClick(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, error]); // Include error to prevent typing during shake animation if needed, though handleNumberClick handles length

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center text-white font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center w-full max-w-xs"
      >
        {/* Lock Icon */}
        <div className="w-16 h-16 bg-zinc-900 border border-white/10 rounded-2xl flex items-center justify-center mb-6 shadow-2xl shadow-white/5">
          <Lock size={28} className="text-zinc-400" />
        </div>

        {/* Text */}
        <h1 className="text-2xl font-bold mb-2 tracking-tight">Restricted Access</h1>
        <p className="text-zinc-500 text-[10px] font-mono tracking-[0.3em] uppercase mb-10">Enter Security PIN</p>

        {/* PIN Dots */}
        <div className={`flex gap-6 mb-16 ${error ? 'animate-shake' : ''}`}>
          {[...Array(4)].map((_, i) => (
            <motion.div
              key={i}
              animate={{ 
                scale: pin.length > i ? 1.2 : 1,
                backgroundColor: pin.length > i ? (error ? '#ef4444' : '#ffffff') : '#27272a'
              }}
              className="w-3 h-3 rounded-full transition-colors duration-200"
            />
          ))}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-x-8 gap-y-6 w-full px-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleNumberClick(num.toString())}
              className="w-16 h-16 rounded-full border border-white/5 bg-zinc-900/50 flex items-center justify-center text-xl font-medium hover:bg-zinc-800 hover:border-white/10 active:scale-95 transition-all duration-200"
            >
              {num}
            </button>
          ))}
          
          {/* Bottom Row */}
          <button className="w-16 h-16 flex items-center justify-center text-zinc-600 hover:text-zinc-400 transition-colors">
            <ScanFace size={24} />
          </button>
          
          <button
            onClick={() => handleNumberClick('0')}
            className="w-16 h-16 rounded-full border border-white/5 bg-zinc-900/50 flex items-center justify-center text-xl font-medium hover:bg-zinc-800 hover:border-white/10 active:scale-95 transition-all duration-200"
          >
            0
          </button>
          
          <button
            onClick={handleDelete}
            className="w-16 h-16 flex items-center justify-center text-zinc-600 hover:text-zinc-400 active:scale-95 transition-all duration-200"
          >
            <Delete size={24} />
          </button>
        </div>

        {/* Footer */}
        <div className="mt-24 text-[10px] font-mono tracking-[0.4em] text-zinc-700 uppercase">
          Secure Vault V2.0
        </div>
      </motion.div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-8px); }
          75% { transform: translateX(8px); }
        }
        .animate-shake {
          animation: shake 0.2s ease-in-out 0s 2;
        }
      `}} />
    </div>
  );
}
