import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { statusBannerVariants } from "../animations/variants";
import type { MessageTone } from "../types/game";

interface GameStatusProps {
  message: string;
  tone: MessageTone;
  action?: { label: string; onClick: () => void; autoFocus?: boolean };
}

const ICONS = {
  neutral: Info,
  win: CheckCircle2,
  loss: XCircle,
  hint: Lightbulb,
  error: AlertTriangle,
};

export function GameStatus({ message, tone, action }: GameStatusProps) {
  const Icon = ICONS[tone];

  return (
    <div className={`message message-${tone}`}>
      {/* The live region stays mounted so screen readers hear each change. */}
      <div role="status" aria-live="polite">
        <motion.p
          key={message}
          variants={statusBannerVariants}
          initial="initial"
          animate="animate"
        >
          <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{message}</span>
        </motion.p>
      </div>
      {action && (
        <button
          className="btn"
          type="button"
          autoFocus={action.autoFocus}
          onClick={action.onClick}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
