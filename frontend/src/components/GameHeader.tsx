import {
  CircleHelp,
  Moon,
  Shapes,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Theme } from "../hooks/usePreferences";
import { ComicText } from "./ComicText";
import { IconButton } from "./IconButton";

interface GameHeaderProps {
  /** Wins so far. The title glitches when it changes. */
  wins: number;
  theme: Theme;
  colourBlind: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onToggleColourBlind: () => void;
  onOpenHelp: () => void;
}

export function GameHeader({
  wins,
  theme,
  colourBlind,
  soundOn,
  onToggleSound,
  onToggleTheme,
  onToggleColourBlind,
  onOpenHelp,
}: GameHeaderProps) {
  return (
    <header className="header">
      <div className="brand">
        <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M0 0h24v24H0z" fill="var(--yellow)" />
          <path d="M8 24v-8h8V8h8v16z" fill="var(--magenta)" />
        </svg>
        {/* A new key mounts it again, which plays the glitch again. */}
        <h1 key={wins}>
          <ComicText text="Flood Fill" />
        </h1>
      </div>
      <div className="header-actions">
        <IconButton
          icon={<Shapes />}
          label="Colour-blind mode"
          pressed={colourBlind}
          tooltipAlign="end"
          onClick={onToggleColourBlind}
        />
        <IconButton
          icon={soundOn ? <Volume2 /> : <VolumeX />}
          label={soundOn ? "Mute sound" : "Turn sound on"}
          ownSound
          tooltipAlign="end"
          onClick={onToggleSound}
        />
        <IconButton
          icon={theme === "dark" ? <Sun /> : <Moon />}
          label={theme === "dark" ? "Use light theme" : "Use dark theme"}
          tooltipAlign="end"
          onClick={onToggleTheme}
        />
        <IconButton
          icon={<CircleHelp />}
          label="How to play"
          shortcut="?"
          tooltipAlign="end"
          onClick={onOpenHelp}
        />
      </div>
    </header>
  );
}
