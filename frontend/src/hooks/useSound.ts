import { useEffect } from "react";
import { sound } from "../audio/sound";

const UNLOCK_EVENTS = ["pointerup", "click", "keydown"] as const;

/**
 * Starts audio on the first click or key press and gives every button a quiet
 * tick, except those marked data-own-sound, which play something of their own.
 */
export function useSound(): void {
  useEffect(() => {
    const onPress = (event: MouseEvent) => {
      const button = (event.target as Element | null)?.closest?.("button");
      if (!button || button.getAttribute("aria-disabled") === "true") return;
      if (button.dataset.ownSound === undefined) sound.press();
    };

    // These stay on: phones pause audio whenever the player leaves the page.
    for (const type of UNLOCK_EVENTS) {
      window.addEventListener(type, sound.unlock, true);
    }
    // Before the click is handled, which can swap the icon that was clicked or
    // disable its button.
    document.addEventListener("click", onPress, true);
    return () => {
      for (const type of UNLOCK_EVENTS) {
        window.removeEventListener(type, sound.unlock, true);
      }
      document.removeEventListener("click", onPress, true);
    };
  }, []);
}
