import type { ReactNode } from "react";

interface IconButtonProps {
  icon: ReactNode;
  /** Accessible name, also shown as the tooltip. */
  label: string;
  /** Text shown with the icon. */
  caption?: string;
  shortcut?: string;
  pressed?: boolean;
  disabled?: boolean;
  /** Draws the eye to the button as the natural next step. */
  suggested?: boolean;
  /** Shows that the button's work is under way. */
  busy?: boolean;
  tooltipAlign?: "center" | "end";
  /** Plays a sound of its own, so it skips the usual button tick. */
  ownSound?: boolean;
  onClick: () => void;
}

export function IconButton({
  icon,
  label,
  caption,
  shortcut,
  pressed,
  disabled = false,
  suggested = false,
  busy = false,
  tooltipAlign = "center",
  ownSound = false,
  onClick,
}: IconButtonProps) {
  const classes = ["btn", caption ? "has-caption" : "icon-btn"];
  if (suggested) classes.push("is-suggested");
  if (busy) classes.push("is-busy");

  return (
    <button
      className={classes.join(" ")}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      // Not the disabled attribute: that would drop keyboard focus whenever a
      // button becomes unavailable, for example after the last undo.
      aria-disabled={disabled}
      aria-keyshortcuts={shortcut}
      data-tip={shortcut ? `${label} (${shortcut})` : label}
      data-tip-align={tooltipAlign}
      data-own-sound={ownSound ? "" : undefined}
      onClick={() => {
        if (!disabled) onClick();
      }}
    >
      {icon}
      {caption && <span>{caption}</span>}
    </button>
  );
}
