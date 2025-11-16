"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause } from "lucide-react";

export default function MetronomeApp() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [isDragging, setIsDragging] = useState(false);
  const [rotation, setRotation] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const dialRef = useRef<HTMLDivElement>(null);

  // Initialize audio context
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Play metronome tick sound
  const playTick = useCallback(() => {
    if (!audioContextRef.current) return;
    
    const oscillator = audioContextRef.current.createOscillator();
    const gainNode = audioContextRef.current.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContextRef.current.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContextRef.current.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.1);
    
    oscillator.start(audioContextRef.current.currentTime);
    oscillator.stop(audioContextRef.current.currentTime + 0.1);
  }, []);

  // Start/stop metronome
  const toggleMetronome = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    } else {
      setIsPlaying(true);
      const interval = 60000 / bpm;
      intervalRef.current = setInterval(playTick, interval);
    }
  }, [isPlaying, bpm, playTick]);

  // Update interval when BPM changes
  useEffect(() => {
    if (isPlaying && intervalRef.current) {
      clearInterval(intervalRef.current);
      const interval = 60000 / bpm;
      intervalRef.current = setInterval(playTick, interval);
    }
  }, [bpm, isPlaying, playTick]);

  // Handle dial rotation
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !dialRef.current) return;
    
    const rect = dialRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
    let degrees = (angle * 180) / Math.PI + 90;
    
    // Normalize to 0-360 range
    if (degrees < 0) degrees += 360;
    
    // Limit rotation to 270 degrees (from -135 to 135)
    if (degrees > 135 && degrees < 225) return;
    
    setRotation(degrees);
    
    // Convert rotation to BPM (40-208 BPM)
    let bpmValue;
    if (degrees <= 135) {
      bpmValue = Math.round(40 + (degrees / 135) * 84); // 40-124 BPM
    } else {
      bpmValue = Math.round(124 + ((degrees - 225) / 135) * 84); // 124-208 BPM
    }
    
    setBpm(Math.max(40, Math.min(208, bpmValue)));
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Add global mouse event listeners
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Visual metronome animation
  const [beat, setBeat] = useState(0);
  
  useEffect(() => {
    if (isPlaying) {
      const interval = 60000 / bpm;
      const beatInterval = setInterval(() => {
        setBeat(prev => (prev + 1) % 2);
      }, interval);
      return () => clearInterval(beatInterval);
    } else {
      setBeat(0);
    }
  }, [isPlaying, bpm]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 shadow-2xl border border-white/20 max-w-md w-full">
        {/* Title */}
        <h1 className="text-3xl font-bold text-white text-center mb-8">
          Metronome
        </h1>

        {/* Visual Metronome */}
        <div className="relative h-32 mb-8 flex items-center justify-center">
          <div className="relative w-24 h-24">
            {/* Pendulum arm */}
            <div 
              className={`absolute top-0 left-1/2 w-1 h-20 bg-gradient-to-b from-yellow-400 to-yellow-600 origin-top transition-transform duration-100 ${beat === 0 ? '-rotate-12' : 'rotate-12'}`}
              style={{ transformOrigin: 'top center' }}
            />
            {/* Pendulum weight */}
            <div 
              className={`absolute w-6 h-6 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full transition-all duration-100 ${beat === 0 ? 'bottom-0 left-0' : 'bottom-0 right-0'}`}
            />
            {/* Pivot point */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-gray-700 rounded-full border-2 border-gray-500" />
          </div>
        </div>

        {/* BPM Display */}
        <div className="text-center mb-8">
          <div className="text-5xl font-bold text-white mb-2">{bpm}</div>
          <div className="text-gray-300 text-sm uppercase tracking-wider">BPM</div>
        </div>

        {/* Speed Control Dial */}
        <div className="relative mb-8 flex justify-center">
          <div 
            ref={dialRef}
            className="relative w-48 h-48 rounded-full bg-gradient-to-br from-gray-800 to-gray-900 shadow-2xl cursor-pointer select-none"
            onMouseDown={handleMouseDown}
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            {/* Dial markings */}
            <div className="absolute inset-4 rounded-full border-4 border-gray-600">
              {/* Tick marks */}
              {[...Array(12)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-0.5 h-4 bg-gray-400 top-0 left-1/2 transform -translate-x-1/2 origin-bottom"
                  style={{ transform: `translateX(-50%) rotate(${i * 30}deg) translateY(-100%)` }}
                />
              ))}
            </div>
            
            {/* Dial pointer */}
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-1 h-8 bg-red-500 rounded-full" />
            
            {/* Center cap */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full shadow-inner border-2 border-gray-600" />
          </div>
        </div>

        {/* Play/Stop Button */}
        <div className="flex justify-center">
          <Button
            onClick={toggleMetronome}
            size="lg"
            className={`w-20 h-20 rounded-full shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 ${
              isPlaying 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-green-500 hover:bg-green-600'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 text-white" />
            ) : (
              <Play className="w-8 h-8 text-white ml-1" />
            )}
          </Button>
        </div>

        {/* Instructions */}
        <p className="text-center text-gray-400 text-sm mt-6">
          Drag the dial to adjust tempo • Click play to start
        </p>
      </div>
    </div>
  );
}