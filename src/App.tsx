import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Disc, Gamepad2, RefreshCw } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 14 }, { x: 10, y: 15 }, { x: 10, y: 16 }];
const INITIAL_DIR = { x: 0, y: -1 };
const INITIAL_SPEED = 140;

const TRACKS = [
  { id: 1, title: "Neural Net Neon", author: "AI Core Null", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "Cybernetic Groove", author: "AI Core Gen", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "Synthwave Protocol", author: "AI Core Flux", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);
  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 10, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const dirRef = useRef(INITIAL_DIR);
  const nextDirRef = useRef(INITIAL_DIR);
  const audioRef = useRef<HTMLAudioElement>(null);

  const spawnFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while(true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      const onSnake = currentSnake.some(s => s.x === newFood.x && s.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setFood(spawnFood(INITIAL_SNAKE));
    setScore(0);
    setGameOver(false);
    dirRef.current = { x: 0, y: -1 };
    nextDirRef.current = { x: 0, y: -1 };
    setIsGameRunning(true);
  };

  const gameLoop = useCallback(() => {
    if (!isGameRunning || gameOver) return;

    dirRef.current = nextDirRef.current;
    const currentDirection = dirRef.current;
    
    setSnake(prevSnake => {
      const head = { ...prevSnake[0] };
      head.x += currentDirection.x;
      head.y += currentDirection.y;

      // Wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        setGameOver(true);
        setIsGameRunning(false);
        return prevSnake;
      }

      // Self collision
      if (prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        setGameOver(true);
        setIsGameRunning(false);
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];

      // Food collision
      if (head.x === food.x && head.y === food.y) {
        setScore(s => s + 10);
        setFood(spawnFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [isGameRunning, gameOver, food, spawnFood]);

  const speed = isGameRunning && !gameOver ? Math.max(50, INITIAL_SPEED - Math.floor(score / 50) * 8) : null;
  useInterval(gameLoop, speed);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) {
        e.preventDefault();
      }
      
      if (!isGameRunning && !gameOver && (key === "Enter" || key === " ")) {
        setIsGameRunning(true);
        return;
      }
      if (gameOver && (key === "Enter" || key === " ")) {
        resetGame();
        return;
      }
      
      const current = dirRef.current;
      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (current.y !== 1) nextDirRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (current.y !== -1) nextDirRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (current.x !== 1) nextDirRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (current.x !== -1) nextDirRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameRunning, gameOver]);

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      audioRef.current?.play().catch(console.error);
      setIsPlaying(true);
    }
  };

  const nextTrack = useCallback(() => {
    setCurrentTrack(prev => (prev + 1) % TRACKS.length);
  }, []);

  const prevTrack = useCallback(() => {
    setCurrentTrack(prev => (prev - 1 + TRACKS.length) % TRACKS.length);
  }, []);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack, isPlaying]);

  return (
    <div className="min-h-screen bg-slate-950 font-mono text-cyan-50 flex justify-center items-center overflow-auto p-4">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-fuchsia-900/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-6xl w-full flex flex-col lg:flex-row gap-12 items-center justify-center relative z-10 py-10">
        
        {/* GAME SECTION */}
        <div className="flex flex-col items-center w-full max-w-[450px]">
          <h1 className="text-4xl md:text-5xl font-black mb-8 text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-cyan-400 drop-shadow-[0_0_10px_rgba(217,70,239,0.5)] tracking-widest text-center">
            NEON<span className="text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.8)]">SNAKE</span>
          </h1>

          <div className="flex justify-between items-end w-full mb-3 px-1">
            <div className="text-xl font-bold flex items-center gap-2">
              <Gamepad2 className="w-6 h-6 text-fuchsia-500" />
              <span className="text-cyan-400 tracking-widest">SCORE:</span>
              <span className="text-white drop-shadow-[0_0_8px_white]">{score}</span>
            </div>
            {gameOver && (
              <span className="text-red-400 animate-pulse font-bold tracking-widest text-sm">
                CRITICAL FAILURE
              </span>
            )}
          </div>

          <div 
            className="w-full relative border-[3px] border-fuchsia-500/80 shadow-[0_0_30px_rgba(217,70,239,0.3)] bg-black grid rounded-xl overflow-hidden aspect-square"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` 
            }}
          >
            {[...Array(GRID_SIZE * GRID_SIZE)].map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              
              const isSnakeHead = snake[0].x === x && snake[0].y === y;
              const isSnakeBody = snake.some((s, idx) => idx !== 0 && s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;

              return (
                <div 
                  key={i} 
                  className={`w-full h-full border-[1px] border-slate-900/40
                    ${isSnakeHead ? 'bg-cyan-300 shadow-[0_0_15px_#67e8f9] z-10 scale-105 rounded-sm' : ''}
                    ${isSnakeBody ? 'bg-cyan-600/80 shadow-[0_0_8px_rgba(8,145,178,0.8)]' : ''}
                    ${isFood ? 'bg-fuchsia-500 shadow-[0_0_15px_#d946ef] rounded-full animate-pulse z-10 scale-75' : ''}
                  `}
                />
              );
            })}

            {(!isGameRunning && !gameOver && score === 0) && (
              <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center backdrop-blur-sm z-20">
                <button 
                  onClick={() => setIsGameRunning(true)}
                  className="group relative px-6 py-3 font-bold text-cyan-400 text-xl tracking-widest overflow-hidden rounded-lg border-2 border-cyan-400/50 hover:border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)] hover:shadow-[0_0_25px_rgba(34,211,238,0.6)] transition-all"
                >
                  <div className="absolute inset-0 w-full h-full bg-cyan-400/10 group-hover:bg-cyan-400/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                  <span className="relative flex items-center gap-2">
                    <Play className="w-5 h-5" /> INITIALIZE
                  </span>
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-red-950/80 flex flex-col items-center justify-center backdrop-blur-md z-20 shadow-[inset_0_0_50px_rgba(248,113,113,0.3)] text-center">
                <h2 className="text-3xl font-black text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)] mb-2 tracking-widest">
                  SYSTEM OFFLINE
                </h2>
                <p className="text-slate-300 mb-6 font-mono">Final Score: <span className="text-white font-bold">{score}</span></p>
                <button 
                  onClick={resetGame}
                  className="group relative px-6 py-3 font-bold text-fuchsia-400 tracking-widest overflow-hidden rounded-lg border-2 border-fuchsia-500/50 hover:border-fuchsia-400 shadow-[0_0_15px_rgba(217,70,239,0.3)] hover:shadow-[0_0_25px_rgba(217,70,239,0.7)] transition-all"
                >
                  <div className="absolute inset-0 w-full h-full bg-fuchsia-500/10 group-hover:bg-fuchsia-500/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                  <span className="relative flex items-center gap-2">
                    <RefreshCw className="w-5 h-5" /> REBOOT
                  </span>
                </button>
              </div>
            )}
          </div>
          <p className="mt-4 text-slate-500 text-sm tracking-widest text-center">
            USE ARROW KEYS OR WASD TO MOVE
          </p>
        </div>

        {/* MUSIC PLAYER SECTION */}
        <div className="w-full max-w-[380px] shrink-0 bg-slate-900/60 p-8 rounded-2xl border-[1px] border-cyan-500/30 shadow-[0_0_40px_rgba(34,211,238,0.1)] relative overflow-hidden backdrop-blur-xl">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-fuchsia-500 to-cyan-400" />
          <div className={`absolute -bottom-32 -right-32 w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full ${isPlaying ? 'animate-pulse' : ''}`} />
          
          <div className="flex items-center justify-between mb-8 relative z-10">
            <h2 className="text-xl font-bold flex items-center gap-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400 uppercase tracking-widest drop-shadow-[0_0_5px_rgba(34,211,238,0.3)]">
              <Disc className={`w-6 h-6 text-cyan-400 ${isPlaying ? 'animate-[spin_3s_linear_infinite]' : ''}`} />
              SYNTH DECK
            </h2>
            <div className="flex items-center gap-1.5 text-[10px] text-fuchsia-400 font-bold bg-fuchsia-500/10 px-3 py-1.5 rounded-full border border-fuchsia-500/20 tracking-wider">
              <Volume2 className="w-3 h-3" />
              LIVE
            </div>
          </div>

          <div className="space-y-8 relative z-10">
            {/* Track Info */}
            <div className="text-center group">
              <div className="bg-black/50 border border-slate-800 rounded-xl p-5 transition-all group-hover:border-slate-700 shadow-[inset_0_4px_20px_rgba(0,0,0,0.5)]">
                <div className="flex justify-center mb-3">
                  <div className={`flex gap-1.5 h-10 items-end ${isPlaying ? 'opacity-100' : 'opacity-30'}`}>
                    {[40, 70, 45, 90, 60, 30].map((h, i) => (
                      <div 
                        key={i} 
                        className={`w-1.5 bg-cyan-400 rounded-t-sm ${isPlaying ? 'animate-pulse' : ''}`}
                        style={{
                          height: `${h}%`,
                          animationDelay: `${i * 150}ms`
                        }}
                      />
                    ))}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-white mb-1 truncate drop-shadow-[0_0_5px_rgba(255,255,255,0.3)]">
                  {TRACKS[currentTrack].title}
                </h3>
                <p className="text-slate-400 text-xs tracking-widest uppercase">{TRACKS[currentTrack].author}</p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center items-center gap-6">
              <button 
                onClick={prevTrack} 
                className="p-3 text-slate-400 hover:text-cyan-400 hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.8)] transition-all active:scale-95"
              >
                <SkipBack className="w-7 h-7 fill-current" />
              </button>
              
              <button 
                onClick={togglePlay} 
                className="w-16 h-16 rounded-full bg-gradient-to-br from-fuchsia-500 to-fuchsia-700 text-white flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_20px_rgba(217,70,239,0.5)] hover:shadow-[0_0_30px_rgba(217,70,239,0.7)] active:scale-95 border border-fuchsia-400/50"
              >
                {isPlaying ? 
                  <Pause className="w-7 h-7 fill-current" /> : 
                  <Play className="w-8 h-8 fill-current translate-x-0.5" />
                }
              </button>
              
              <button 
                onClick={nextTrack} 
                className="p-3 text-slate-400 hover:text-cyan-400 hover:drop-shadow-[0_0_8px_rgba(34,211,238,0.8)] transition-all active:scale-95"
              >
                <SkipForward className="w-7 h-7 fill-current" />
              </button>
            </div>
            
             <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold tracking-widest pt-4 border-t border-slate-800/50">
              <span>TRACK 0{currentTrack + 1}</span>
              <span>AI GENERATED</span>
            </div>
          </div>
        </div>
      </div>

      <audio 
        ref={audioRef}
        src={TRACKS[currentTrack].url}
        onEnded={nextTrack}
      />
    </div>
  );
}
