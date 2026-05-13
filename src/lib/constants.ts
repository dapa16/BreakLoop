import { UserProfile } from './types';

export const LEVEL_EXP_THRESHOLD = 150;

export function calculateLevel(exp: number) {
  const level = Math.floor(exp / LEVEL_EXP_THRESHOLD) + 1;
  const currentLevelExp = exp % LEVEL_EXP_THRESHOLD;
  const progress = (currentLevelExp / LEVEL_EXP_THRESHOLD) * 100;
  
  return {
    level,
    currentLevelExp,
    nextLevelExp: LEVEL_EXP_THRESHOLD,
    progress
  };
}

export const REWARDS = [
  { id: 'none', name: 'Default', minLevel: 1, color: 'border-white' },
  { id: 'bronze', name: 'Bronze Warrior', minLevel: 2, color: 'border-amber-600' },
  { id: 'silver', name: 'Silver Guardian', minLevel: 5, color: 'border-slate-400' },
  { id: 'gold', name: 'Gold Champion', minLevel: 10, color: 'border-yellow-400' },
  { id: 'neon', name: 'Neon Voyager', minLevel: 20, color: 'border-neon' },
];

export const CHALLENGE_DATA = {
  push_up: { name: 'Push Ups', count: '10x', exp: 40, icon: 'Zap', durationSec: 60 },
  stretch: { name: 'Body Stretch', count: '30s', exp: 25, icon: 'Accessibility', durationSec: 30 },
  drink_water: { name: 'Hydrate', count: '1 Glass', exp: 15, icon: 'Droplets', durationSec: 15 },
};
