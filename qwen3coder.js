"use client";

import { useState, useEffect, useRef } from "react";
import { Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

export default function MetronomeApp() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [lastTapTime, setLastTapTime] = useState<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const pendulumRef = useRef<HTMLDivElement>(null);

  // Handle metronome ticking
  useEffect(() => {
    if (isPlaying) {
      const interval = 60000 / bpm;
      intervalRef.current = setInterval(() => {
        playClick();
        // Trigger pendulum animation
        if (pendulumRef.current) {
          pendulumRef.current.classList.remove('animate-pendulum');
          // Force reflow
          void pendulumRef.current.offsetWidth;
          pendulumRef.current.classList.add('animate-pendulum');
        }
      }, interval);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, bpm]);

  const playClick = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const context = audioContextRef.current;
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    
    oscillator.frequency.value = 880;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.1);
    
    oscillator.start();
    oscillator.stop(context.currentTime + 0.1);
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleTapTempo = () => {
    const now = Date.now();
    if (lastTapTime) {
      const diff = now - lastTapTime;
      if (diff > 300 && diff < 2000) { // Between 30 BPM and 200 BPM
        const newBpm = Math.round(60000 / diff);
        setBpm(Math.min(Math.max(newBpm, 40), 240));
      }
    }
    setLastTapTime(now);
    
    // Reset tap after 2 seconds
    setTimeout(() => {
      setLastTapTime(null);
    }, 2000);
  };

  const handleBpmChange = (value: number[]) => {
    setBpm(value[0]);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="mb-8 text-center text-3xl font-bold text-gray-800">Metronome</h1>
        
        {/* Visual Metronome */}
        <div className="mb-10 flex justify-center">
          <div className="relative h-48 w-48">
            {/* Metronome Base */}
            <div className="absolute bottom-0 h-4 w-32 rounded-full bg-gray-800"></div>
            
            {/* Pendulum */}
            <div 
              ref={pendulumRef}
              className="absolute left-1/2 top-0 h-40 w-1 origin-top -translate-x-1/2 rounded-full bg-gray-700"
              style={{ 
                transform: `translateX(-50%) rotate(0deg)`,
                transformOrigin: 'top center'
              }}
            ></div>
            
            {/* Pendulum Weight */}
            <div 
              className="absolute left-1/2 top-36 h-6 w-6 -translate-x-1/2 rounded-full bg-red-500"
            ></div>
            
            {/* Center Pivot */}
            <div className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full bg-gray-900"></div>
          </div>
        </div>
        
        {/* BPM Display */}
        <div className="mb-8 text-center">
          <div className="text-5xl font-bold text-gray-800">{bpm}</div>
          <div className="text-gray-600">BPM</div>
        </div>
        
        {/* Speed Control Slider */}
        <div className="mb-8 px-2">
          <div className="mb-2 flex justify-between text-sm text-gray-600">
            <span>40 BPM</span>
            <span>240 BPM</span>
          </div>
          <Slider
            value={[bpm]}
            onValueChange={handleBpmChange}
            min={40}
            max={240}
            step={1}
            className="w-full"
          />
        </div>
        
        {/* Controls */}
        <div className="flex justify-center gap-4">
          <Button
            onClick={togglePlay}
            className={`h-14 w-14 rounded-full ${isPlaying ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
          >
            {isPlaying ? <Pause className="h-6 w-6 text-white" /> : <Play className="h-6 w-6 text-white" />}
          </Button>
          
          <Button
            onClick={handleTapTempo}
            variant="outline"
            className="h-14 px-6 text-lg font-semibold"
          >
            Tap Tempo
          </Button>
        </div>
      </div>
      
      {/* Custom Animation */}
      <style jsx>{`
        @keyframes pendulum {
          0% { transform: translateX(-50%) rotate(-30deg); }
          50% { transform: translateX(-50%) rotate(30deg); }
          100% { transform: translateX(-50%) rotate(-30deg); }
        }
        .animate-pendulum {
          animation: pendulum ${60000/bpm}ms infinite ease-in-out;
        }
      `}</style>
    </div>
  );
}