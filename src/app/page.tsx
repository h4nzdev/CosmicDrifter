
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Rocket, InfinityIcon, BookOpen, Volume2, VolumeX } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  const [isMuted, setIsMuted] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const mutedPreference = localStorage.getItem('cosmic-drifter-muted');
    if (mutedPreference) {
      setIsMuted(JSON.parse(mutedPreference));
    } else {
      setIsMuted(true); // Default to muted
    }
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
      if (hasInteracted && !isMuted) {
        audioRef.current.play().catch(error => {
          console.log("Audio play was prevented.", error);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isMuted, hasInteracted]);

  useEffect(() => {
    localStorage.setItem('cosmic-drifter-muted', JSON.stringify(isMuted));
  }, [isMuted]);
  
  const toggleMute = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
    }
    setIsMuted(prev => !prev);
  }

  const handleFirstInteraction = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
    }
  }

  return (
    <main 
      className="flex min-h-screen w-full flex-col items-center justify-center p-4"
      onClick={handleFirstInteraction}
    >
      <audio ref={audioRef} src="/backgroundmusic.mp3" loop />
      <div className="absolute top-4 right-4 z-20">
          <Button onClick={toggleMute} variant="outline" size="icon">
            {isMuted ? <VolumeX /> : <Volume2 />}
            <span className="sr-only">Toggle Sound</span>
          </Button>
      </div>

      <div className="absolute inset-0 h-full w-full bg-background bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="z-10 flex flex-col items-center text-center">
        <Rocket className="mb-6 h-20 w-20 text-primary" />
        <h1 className="font-headline text-6xl font-bold tracking-tighter text-primary md:text-8xl">
          Cosmic Drifter
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          A light suddenly came out of nowhere and all of humanity became a zombie and there is only one cure. The scientist discovered that the cure was on the International Space Station, but the thing is, it is lost in the Milky Way.
        </p>

        <Card className="mt-12 w-full max-w-md">
          <CardHeader>
            <CardTitle>Choose Your Mission</CardTitle>
            <CardDescription>Select a game mode to begin your journey.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Link href="/game?mode=story" passHref>
              <Button size="lg" className="w-full font-bold">
                <BookOpen className="mr-2 h-5 w-5" />
                Story Mode
              </Button>
            </Link>
            <Link href="/game?mode=endless" passHref>
              <Button size="lg" variant="secondary" className="w-full font-bold">
                <InfinityIcon className="mr-2 h-5 w-5" />
                Endless Mode
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
