import { useCallback, useEffect, useState } from "react";
import { sound } from "../audio/sound";

export type Theme = "light" | "dark";

// index.html reads the theme key too, before the app loads.
const THEME_KEY = "flood-fill:theme";
const COLOUR_BLIND_KEY = "flood-fill:colour-blind";
const SOUND_KEY = "flood-fill:sound";
const VISITED_KEY = "flood-fill:visited";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the setting then lasts until the page closes.
  }
}

export function usePreferences() {
  const [theme, setTheme] = useState<Theme>(() =>
    read(THEME_KEY) === "light" ? "light" : "dark"
  );
  const [colourBlind, setColourBlind] = useState(
    () => read(COLOUR_BLIND_KEY) === "on"
  );
  const [soundOn, setSoundOn] = useState(() => read(SOUND_KEY) !== "off");
  /** Open on the first visit, closed on every later one. */
  const [helpOpen, setHelpOpen] = useState(() => read(VISITED_KEY) === null);

  useEffect(() => write(VISITED_KEY, "yes"), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const background = getComputedStyle(document.documentElement)
      .getPropertyValue("--bg")
      .trim();
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", background);
  }, [theme]);

  useEffect(() => sound.setMuted(!soundOn), [soundOn]);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    write(THEME_KEY, next);
  }, [theme]);

  const toggleColourBlind = useCallback(() => {
    write(COLOUR_BLIND_KEY, colourBlind ? null : "on");
    setColourBlind(!colourBlind);
  }, [colourBlind]);

  const toggleSound = useCallback(() => {
    write(SOUND_KEY, soundOn ? "off" : null);
    setSoundOn(!soundOn);
    sound.setMuted(soundOn);
    if (!soundOn) {
      // Turning sound on answers with a sound.
      sound.unlock();
      sound.press();
    }
  }, [soundOn]);

  return {
    theme,
    toggleTheme,
    colourBlind,
    toggleColourBlind,
    soundOn,
    toggleSound,
    helpOpen,
    setHelpOpen,
  };
}
