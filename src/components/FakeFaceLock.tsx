import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert } from 'lucide-react';

interface FakeFaceLockProps {
  onBypass: () => void;
}

export function FakeFaceLock({ onBypass }: FakeFaceLockProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [phase, setPhase] = useState<'searching' | 'scanning' | 'failed'>('searching');
  const [targetPos, setTargetPos] = useState({ x: 0, y: -40 });

  useEffect(() => {
    let isMounted = true;

    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user' } 
        });
        
        if (isMounted) {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } else {
          stream.getTracks().forEach(track => track.stop());
        }
      } catch (err) {
        if (isMounted) {
          console.error("Camera access denied:", err);
        }
      }
    }
    setupCamera();

    const timers: (NodeJS.Timeout | number)[] = [];
    
    // Improved tracking simulation: Focuses on upper-center where a head usually is
    const moveInterval = setInterval(() => {
      if (!isMounted || phase === 'failed') return;
      
      const time = Date.now() / 1000;
      if (phase === 'searching') {
        // Aggressive searching: wandering near the top-center
        setTargetPos({
          x: Math.sin(time * 2.5) * 60 + Math.cos(time * 4) * 20,
          y: Math.cos(time * 2) * 40 - 60
        });
      } else if (phase === 'scanning') {
        // High-frequency "Magnetic Lock": Micro-jitter to simulate keeping eyes/face centered
        setTargetPos({
          x: (Math.random() - 0.5) * 6,
          y: (Math.random() - 0.5) * 6 - 80 // Anchored higher for facial centering
        });
      }
    }, 30);
    timers.push(moveInterval);

    // Speed up initial "found" lock
    timers.push(setTimeout(() => {
      if (isMounted) setPhase('scanning');
    }, 1200));

    // Fail after a convincing scan duration
    timers.push(setTimeout(() => {
      if (isMounted) setPhase('failed');
    }, 4500));

    return () => {
      isMounted = false;
      timers.forEach(t => {
        if (typeof t === 'number') clearTimeout(t);
        else clearInterval(t);
      });
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [phase]);

  const handleBypass = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    onBypass();
  };

  return (
    <div className="fixed inset-0 z-[101] bg-black overflow-hidden select-none touch-none cursor-none">
      {/* Hidden Bypass Button - TOP LEFT Area (Invisible but large) */}
      <button 
        onClick={handleBypass}
        className="absolute top-0 left-0 w-48 h-48 z-[105] opacity-0 cursor-default"
        aria-label="Secure Access"
      />

      {/* Camera Feed - MIRRORED using transform -scale-x-100 */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted
        className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 transform -scale-x-100 ${
          phase === 'failed' ? 'opacity-20 grayscale blur-md' : 'opacity-60 contrast-110 saturate-50'
        }`}
      />

      {/* Interface Overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <motion.div 
          animate={{ 
            x: targetPos.x,
            y: targetPos.y,
            width: phase === 'searching' ? 240 : 340,
            height: phase === 'searching' ? 240 : 420,
            opacity: phase === 'failed' ? 0.05 : 1,
            scale: phase === 'searching' ? 0.9 : 1,
          }}
          transition={{ 
            type: 'spring', 
            stiffness: phase === 'scanning' ? 600 : 150, 
            damping: 30 
          }}
          className={`relative border-2 rounded-[3.5rem] transition-colors duration-700 ${
            phase === 'failed' ? 'border-red-500/10' : 
            phase === 'scanning' ? 'border-white/60 shadow-[0_0_120px_rgba(255,255,255,0.2)]' : 
            'border-white/20'
          }`}
        >
          {/* Enhanced Recognition Brackets */}
          <div className="absolute -top-4 -left-4 w-20 h-20 border-t-[10px] border-l-[10px] border-white/90 rounded-tl-[3.5rem] shadow-glow" />
          <div className="absolute -top-4 -right-4 w-20 h-20 border-t-[10px] border-r-[10px] border-white/90 rounded-tr-[3.5rem] shadow-glow" />
          <div className="absolute -bottom-4 -left-4 w-20 h-20 border-b-[10px] border-l-[10px] border-white/90 rounded-bl-[3.5rem] shadow-glow" />
          <div className="absolute -bottom-4 -right-4 w-20 h-20 border-b-[10px] border-r-[10px] border-white/90 rounded-br-[3.5rem] shadow-glow" />

          {/* Active Laser Scan */}
          <AnimatePresence>
            {phase === 'scanning' && (
              <motion.div 
                initial={{ top: '15%', opacity: 0 }}
                animate={{ top: ['15%', '85%', '15%'], opacity: 1 }}
                transition={{ 
                  top: { duration: 1.4, repeat: Infinity, ease: "linear" },
                  opacity: { duration: 0.3 }
                }}
                className="absolute left-10 right-10 h-[5px] bg-white shadow-[0_0_50px_rgba(255,255,255,1)] z-10 blur-[0.5px] rounded-full"
              />
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Failure State */}
      <AnimatePresence>
        {phase === 'failed' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-black/95 backdrop-blur-3xl"
          >
            <div className="text-center">
              <motion.div 
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 0.4, repeat: 2 }}
                className="w-16 h-16 bg-red-500/10 border border-red-500/50 rounded-full flex items-center justify-center mx-auto mb-12 shadow-[0_0_80px_rgba(239,68,68,0.5)]"
              >
                <ShieldAlert className="text-red-500" size={24} />
              </motion.div>
              <div className="space-y-3">
                <p className="text-zinc-600 text-[9px] tracking-[1.5em] font-mono uppercase">Identity Unknown</p>
                <p className="text-red-500/50 text-[10px] tracking-[0.5em] uppercase font-bold">Manual Entry Required</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-0 bg-radial-gradient from-transparent via-black/10 to-black/95 pointer-events-none" />
      
      {/* Tiny Tracking Indicators */}
      <div className="absolute top-10 right-10 flex flex-col gap-2 opacity-20 pointer-events-none">
        <div className="flex gap-1 justify-end">
          {Array.from({ length: 3 }).map((_, i) => (
             <motion.div 
               key={i} 
               animate={{ opacity: [0.1, 1, 0.1] }} 
               transition={{ duration: 0.5, delay: i * 0.1, repeat: Infinity }}
               className="w-2 h-1 bg-white" 
             />
          ))}
        </div>
        <p className="text-[8px] text-white font-mono text-right">SECURE_FEED_LOCKED</p>
      </div>
    </div>
  );
}
