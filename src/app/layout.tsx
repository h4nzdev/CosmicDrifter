
'use client';

import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';

// export const metadata: Metadata = {
//   title: 'Cosmic Drifter',
//   description: 'An AI-powered space shooter game.',
// };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [isMuted, setIsMuted] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const mutedPreference = localStorage.getItem('cosmic-drifter-muted');
    if (mutedPreference) {
      const savedMuteStatus = JSON.parse(mutedPreference);
      setIsMuted(savedMuteStatus);
      if (audioRef.current) {
        audioRef.current.muted = savedMuteStatus;
      }
    } else {
      setIsMuted(true); // Default to muted
      if (audioRef.current) {
        audioRef.current.muted = true;
      }
    }
  }, []);

  const handleFirstInteraction = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
      if (!isMuted && audioRef.current) {
        audioRef.current.play().catch(error => {
          console.log("Audio play was prevented on initial interaction.", error);
        });
      }
    }
  };

  const toggleMute = () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    localStorage.setItem('cosmic-drifter-muted', JSON.stringify(newMutedState));
    if (audioRef.current) {
      audioRef.current.muted = newMutedState;
      if (!newMutedState && hasInteracted) {
        audioRef.current.play().catch(error => {
          console.log("Audio play was prevented on toggle.", error);
        });
      } else {
        audioRef.current.pause();
      }
    }
  };
  
  return (
    <html lang="en" className="dark">
      <head>
        <title>Cosmic Drifter</title>
        <meta name="description" content="An AI-powered space shooter game." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased" onClick={handleFirstInteraction}>
        <div className="absolute top-4 right-4 z-20">
            <Button onClick={toggleMute} variant="outline" size="icon">
              {isMuted ? <VolumeX /> : <Volume2 />}
              <span className="sr-only">Toggle Sound</span>
            </Button>
        </div>
        <audio ref={audioRef} src="/backgroundmusic.mp3" loop />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
