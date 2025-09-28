"use client";

import React, { useRef, useEffect, useState, useCallback, Suspense } from 'react';
import type { Player, Enemy, Bullet, PowerUp, Star, StoryLevel } from '@/lib/types';
import { getAdaptiveDifficulty } from '@/app/actions';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Gamepad2, Home, RotateCw, Pause, Play } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import GameOverDialog from './game-over-dialog';

const storyLevels: StoryLevel[] = [
  { level: 1, title: "The Anomaly", dialogue: ["Captain, we've detected a strange energy signature.", "It seems to be the source of the light that hit Earth.", "Proceed with caution."], enemyCount: 10 },
  { level: 2, title: "First Contact", dialogue: ["Hostile lifeforms detected!", "They don't seem friendly. Defend yourself!"], enemyCount: 20 },
  { level: 3, title: "The Swarm", dialogue: ["They're coming in waves!", "Hold them off while we analyze their patterns."], enemyCount: 30 },
  { level: 4, title: "Guardian", dialogue: ["A larger vessel is approaching!", "This must be their leader. Take it down!"], enemyCount: 1, boss: true },
  { level: 5, title: "The Cure?", dialogue: ["You did it! The vessel dropped a container.", "Could this be the cure for Earth? Let's get it home..."], enemyCount: 0 },
];

const CosmicDrifterGame = ({ mode }: { mode: 'story' | 'endless' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();

  // Game state
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'paused' | 'gameOver' | 'levelTransition' | 'storyEnd'>('menu');
  const [score, setScore] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [currentDialogue, setCurrentDialogue] = useState<string[]>([]);
  const [dialogueIndex, setDialogueIndex] = useState(0);

  // Refs for game objects to avoid re-renders in game loop
  const playerRef = useRef<Player>();
  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const starsRef = useRef<Star[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const gameTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const difficultySettingsRef = useRef({ enemySpawnRate: 1, enemyAttackPower: 1, enemySpeed: 1, powerUpFrequency: 0.1 });

  const resetGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    playerRef.current = {
      x: canvas.width / 2, y: canvas.height - 60, radius: 20, speed: 250, health: 100, maxHealth: 100,
      dx: 0, dy: 0, isInvincible: false, powerUps: {}
    };
    enemiesRef.current = [];
    bulletsRef.current = [];
    powerUpsRef.current = [];
    setScore(0);
    gameTimeRef.current = 0;
    setCurrentLevel(1);
    
    if (mode === 'story') {
      const levelData = storyLevels[0];
      setCurrentDialogue(levelData.dialogue);
      setDialogueIndex(0);
      setGameState('levelTransition');
    } else {
      setGameState('playing');
    }
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    starsRef.current = Array.from({ length: 200 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2 + 1,
      speed: Math.random() * 30 + 10,
    }));

    resetGame();
  }, [resetGame]);

  const handleNextDialogue = () => {
    if (dialogueIndex < currentDialogue.length - 1) {
      setDialogueIndex(prev => prev + 1);
    } else {
      setGameState('playing');
    }
  };

  const advanceLevel = () => {
    if (mode === 'story') {
      const nextLevelIndex = storyLevels.findIndex(l => l.level === currentLevel + 1);
      if (nextLevelIndex !== -1) {
        setCurrentLevel(prev => prev + 1);
        const levelData = storyLevels[nextLevelIndex];
        setCurrentDialogue(levelData.dialogue);
        setDialogueIndex(0);
        setGameState('levelTransition');
      } else {
        setGameState('storyEnd');
      }
    }
  };

  // AI Difficulty Adjustment
  useEffect(() => {
    const interval = setInterval(async () => {
      if (gameState === 'playing' && playerRef.current) {
        const settings = await getAdaptiveDifficulty({
          playerScore: score,
          level: currentLevel,
          enemiesDefeated: score / 10,
          powerUpsCollected: 0, // Placeholder
          gameTime: gameTimeRef.current,
        });
        difficultySettingsRef.current = settings;
      }
    }, 15000); // Adjust difficulty every 15 seconds
    return () => clearInterval(interval);
  }, [gameState, score, currentLevel]);

  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;

    const gameLoop = (timestamp: number) => {
      const deltaTime = (timestamp - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = timestamp;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw Stars
      starsRef.current.forEach(star => {
        star.y += star.speed * deltaTime;
        if (star.y > canvas.height) {
          star.y = 0;
          star.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = 'white';
        ctx.fillRect(star.x, star.y, star.size, star.size);
      });
      
      if (gameState === 'playing') {
        gameTimeRef.current += deltaTime;
        update(deltaTime);
      }

      draw(ctx);
      animationFrameId = requestAnimationFrame(gameLoop);
    };

    const update = (dt: number) => {
      const p = playerRef.current;
      if (!p) return;

      // Player movement from pointer
      p.x += p.dx * p.speed * dt;
      p.y += p.dy * p.speed * dt;
      p.x = Math.max(p.radius, Math.min(canvas.width - p.radius, p.x));
      p.y = Math.max(p.radius, Math.min(canvas.height - p.radius, p.y));

      // Auto-fire
      if (Math.random() < 0.15) { // Simple fire rate
        bulletsRef.current.push({ x: p.x, y: p.y - p.radius, radius: 5, speed: 500, dx: 0, dy: -1 });
      }

      // Update bullets
      bulletsRef.current.forEach((b, i) => {
        b.y += b.dy * b.speed * dt;
        if (b.y < 0) bulletsRef.current.splice(i, 1);
      });
      
      // Spawn enemies
      const spawnRate = mode === 'endless' ? difficultySettingsRef.current.enemySpawnRate : 2;
      if (Math.random() < 0.01 * spawnRate) {
        enemiesRef.current.push({
          x: Math.random() * canvas.width, y: -20, radius: 15, speed: 50 + Math.random() * 50 * difficultySettingsRef.current.enemySpeed,
          health: 1, type: 'standard', color: '#FF5A5A', dx: 0, dy: 1
        });
      }

      // Update enemies
      enemiesRef.current.forEach((e, i) => {
        e.y += e.dy * e.speed * dt;
        if (e.y > canvas.height + e.radius) enemiesRef.current.splice(i, 1);
      });

      // Collision detection
      bulletsRef.current.forEach((b, bi) => {
        enemiesRef.current.forEach((e, ei) => {
          const dist = Math.hypot(b.x - e.x, b.y - e.y);
          if (dist < b.radius + e.radius) {
            bulletsRef.current.splice(bi, 1);
            enemiesRef.current.splice(ei, 1);
            setScore(s => s + 10);
          }
        });
      });

      enemiesRef.current.forEach((e, ei) => {
         if (!p.isInvincible) {
            const dist = Math.hypot(p.x - e.x, p.y - e.y);
            if (dist < p.radius + e.radius) {
                enemiesRef.current.splice(ei, 1);
                p.health -= 25;
                if(p.health <= 0) setGameState('gameOver');
            }
         }
      });
      
      // Story mode level completion
      if (mode === 'story' && enemiesRef.current.length === 0 && score/10 >= storyLevels[currentLevel-1].enemyCount) {
         if(!storyLevels[currentLevel-1].boss){
            advanceLevel();
         }
      }
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
      const p = playerRef.current;
      if (p) {
        // Draw player
        ctx.fillStyle = '#A050BE';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.radius);
        ctx.lineTo(p.x - p.radius * 0.8, p.y + p.radius * 0.8);
        ctx.lineTo(p.x + p.radius * 0.8, p.y + p.radius * 0.8);
        ctx.closePath();
        ctx.fill();
      }
      
      // Draw bullets
      bulletsRef.current.forEach(b => {
        ctx.fillStyle = '#50B0BE';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      
      // Draw enemies
      enemiesRef.current.forEach(e => {
        ctx.fillStyle = e.color;
        ctx.fillRect(e.x - e.radius, e.y - e.radius, e.radius * 2, e.radius * 2);
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
        if (gameState !== 'playing' || !playerRef.current) return;
        const rect = canvas.getBoundingClientRect();
        const targetX = e.clientX - rect.left;
        const targetY = e.clientY - rect.top;
        const p = playerRef.current;
        
        const angle = Math.atan2(targetY - p.y, targetX - p.x);
        p.dx = Math.cos(angle);
        p.dy = Math.sin(angle);
        
        // If close to target, stop moving
        if(Math.hypot(targetX - p.x, targetY - p.y) < 20) {
            p.dx = 0;
            p.dy = 0;
        }
    };

    const handlePointerUp = () => {
        if(playerRef.current) {
            playerRef.current.dx = 0;
            playerRef.current.dy = 0;
        }
    }
    
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key.toLowerCase() === 'p') {
            setGameState(g => g === 'playing' ? 'paused' : 'playing');
        }
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    
    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState, advanceLevel]);

  return (
    <div className="relative h-full w-full">
      <canvas ref={canvasRef} className="h-full w-full" />
      
      {['playing', 'paused'].includes(gameState) && (
        <div className="pointer-events-none absolute top-0 left-0 w-full p-4 text-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            <div className="w-1/3">
              <p className="text-sm text-muted-foreground">Health</p>
              <Progress value={playerRef.current?.health || 0} className="h-4" />
            </div>
            <div className="text-center">
              <p className="font-headline text-4xl">{score}</p>
              <p className="text-sm text-muted-foreground">{mode === 'story' ? `Level ${currentLevel}` : 'Endless'}</p>
            </div>
            <div className="w-1/3 text-right">
              <Button size="sm" variant="outline" className="pointer-events-auto" onClick={() => setGameState(g => g === 'playing' ? 'paused' : 'playing')}>
                {gameState === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      )}

      {gameState === 'menu' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm">
            <h2 className="font-headline text-5xl mb-8">Ready?</h2>
            <Button size="lg" onClick={resetGame}>Start Game</Button>
        </div>
      )}

      {gameState === 'paused' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm">
            <h2 className="font-headline text-5xl mb-8">Paused</h2>
            <Button size="lg" onClick={() => setGameState('playing')}>Resume</Button>
        </div>
      )}
      
      <GameOverDialog
        isOpen={gameState === 'gameOver'}
        score={score}
        onRestart={resetGame}
      />

      {(gameState === 'levelTransition' || gameState === 'storyEnd') && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-md">
            <div className="max-w-2xl text-center p-8">
                <h2 className="font-headline text-4xl text-primary mb-4">{gameState === 'storyEnd' ? 'Mission Complete' : storyLevels[currentLevel - 1]?.title}</h2>
                <p className="text-xl mb-8">{gameState === 'storyEnd' ? "You've secured the package. Now, let's bring it home and save humanity." : currentDialogue[dialogueIndex]}</p>
                <Button size="lg" onClick={gameState === 'storyEnd' ? () => {} : handleNextDialogue}>
                    {gameState === 'storyEnd' ? <Link href="/">Return to Main Menu</Link> : "Continue"}
                </Button>
            </div>
        </div>
      )}
    </div>
  );
};

export default CosmicDrifterGame;
