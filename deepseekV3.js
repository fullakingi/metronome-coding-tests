"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause } from "lucide-react";

export default function Metronome() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(80);
  const [angle, setAngle] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const tickSoundRef = useRef<OscillatorNode | null>(null);

  // Initialize audio context on first interaction
  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  // Play tick sound
  const playTick = () => {
    initAudio();
    const oscillator = audioContextRef.current!.createOscillator();
    const gainNode = audioContextRef.current!.createGain();
    
    oscillator.type = "sine";
    oscillator.frequency.value = 800;
    gainNode.gain.value = 0.1;
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContextRef.current!.destination);
    
    oscillator.start();
    oscillator.stop(audioContextRef.current!.currentTime + 0.05);
    
    tickSoundRef.current = oscillator;
  };

  // Start/stop metronome
  const toggleMetronome = () => {
    setIsPlaying(!isPlaying);
  };

  // Handle BPM change
  const handleBpmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newBpm = parseInt(e.target.value);
    if (newBpm >= 40 && newBpm <= 200) {
      setBpm(newBpm);
    }
  };

  // Metronome animation and sound
  useEffect(() => {
    if (isPlaying) {
      const interval = 60000 / bpm; // Convert BPM to milliseconds
      let lastTickTime = performance.now();
      
      const animate = (time: number) => {
        if (time - lastTickTime >= interval) {
          playTick();
          setAngle(prev => (prev === 0 ? 30 : 0)); // Toggle between left and right angles
          lastTickTime = time;
        }
        timerRef.current = requestAnimationFrame(animate);
      };
      
      timerRef.current = requestAnimationFrame(animate);
      
      return () => {
        if (timerRef.current) {
          cancelAnimationFrame(timerRef.current);
        }
      };
    } else {
      setAngle(0); // Reset angle when stopped
    }
  }, [isPlaying, bpm]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current);
      }
      if (tickSoundRef.current) {
        tickSoundRef.current.disconnect();
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close();
      }
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8 rounded-xl border border-border bg-card p-8 shadow-lg">
        <h1 className="text-center text-3xl font-bold text-foreground">Metronome</h1>
        
        {/* Visual Metronome */}
        <div className="flex flex-col items-center justify-center space-y-8">
          <div className="relative h-64 w-full">
            {/* Metronome base */}
            <div className="absolute bottom-0 left-1/2 h-4 w-32 -translate-x-1/2 rounded-full bg-primary/20"></div>
            
            {/* Metronome arm */}
            <div 
              className="absolute bottom-4 left-1/2 h-48 w-1 -translate-x-1/2 origin-bottom transform bg-primary transition-transform duration-100"
              style={{ transform: `rotate(${angle}deg)` }}
            >
              {/* Metronome weight */}
              <div className="absolute bottom-0 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full bg-primary"></div>
            </div>
          </div>
          
          {/* BPM Control */}
          <div className="w-full space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">40 BPM</span>
              <span className="text-sm font-medium text-muted-foreground">200 BPM</span>
            </div>
            <input
              type="range"
              min="40"
              max="200"
              value={bpm}
              onChange={handleBpmChange}
              className="w-full accent-primary"
            />
            <div className="text-center">
              <span className="text-4xl font-bold text-foreground">{bpm}</span>
              <span className="ml-1 text-lg text-muted-foreground">BPM</span>
            </div>
          </div>
          
          {/* Play/Stop Button */}
          <Button
            onClick={toggleMetronome}
            size="lg"
            className="h-16 w-16 rounded-full bg-primary hover:bg-primary/90"
          >
            {isPlaying ? (
              <Pause className="h-8 w-8" />
            ) : (
              <Play className="h-8 w-8" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}