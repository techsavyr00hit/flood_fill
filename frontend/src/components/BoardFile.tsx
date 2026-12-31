import type { GameStateReply } from "../types/game";
import { statusName } from "../utils/messages";
import { PRESETS } from "../utils/presets";

interface BoardFileProps {
  gameState: GameStateReply | null;
  /** The computer is looking for a solution or playing it. */
  solving: boolean;
}

/** One line about the board in play. */
export function BoardFile({ gameState, solving }: BoardFileProps) {
  const facts = gameState
    ? [
        ["Size", `${gameState.n} × ${gameState.n}`],
        ["Colours", `${gameState.colours} colours`],
        ["Difficulty", PRESETS[gameState.preset].difficulty],
        ["Status", solving ? "Solving" : statusName(gameState.status)],
      ]
    : [];

  return (
    <section className="board-file" aria-labelledby="board-file-label">
      <h2 id="board-file-label" className="label">
        Board file
      </h2>
      <dl>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className="sr-only">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
