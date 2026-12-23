import { FighterPhoto } from './FighterPhoto';
import { useTheme } from '@/theme/ThemeContext';
import type { Fighter } from '@/types/mma';

export function FighterAvatar({ fighter, size = 48, corner = 'neutral', variant }: {
  fighter: Fighter;
  size?: number;
  corner?: 'red' | 'blue' | 'gold' | 'neutral';
  variant?: 'circle' | 'portrait';
}) {
  const { colors } = useTheme();
  const accents = { red: colors.redCorner, blue: colors.blueCorner, gold: colors.gold, neutral: colors.border };
  return <FighterPhoto fighter={fighter} small priority="low"
    style={{ width: size, height: variant === 'portrait' ? Math.round(size * 1.16) : size,
      ...(variant === 'circle' && { borderRadius: size / 2 }),
      borderBottomWidth: corner === 'neutral' ? 0 : 2, borderBottomColor: accents[corner] }} />;
}
