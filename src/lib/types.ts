export interface GameObject {
  x: number;
  y: number;
  radius: number;
  speed: number;
  dx: number;
  dy: number;
}

export interface Player extends GameObject {
  health: number;
  maxHealth: number;
  isInvincible: boolean;
  powerUps: {
    shield?: { active: boolean; duration: number };
    rapidFire?: { active: boolean; duration: number; originalFireRate: number };
  };
}

export interface Enemy extends GameObject {
  health: number;
  type: 'standard' | 'fast' | 'heavy' | 'boss';
  color: string;
}

export interface Bullet extends GameObject {}

export type PowerUpType = 'shield' | 'rapidFire' | 'health';

export interface PowerUp extends GameObject {
  type: PowerUpType;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
}

export interface StoryLevel {
  level: number;
  title: string;
  dialogue: string[];
  enemyCount: number;
  boss?: boolean;
}
