import { Star } from "lucide-react";
import { useDesk, set, get } from "./store";

export function WatchStar({ id }: { id: string }) {
  const watched = useDesk((s) => s.watch.includes(id));
  const action = watched ? "Remove from watchlist" : "Add to watchlist";
  return (
    <button
      className="icon watch-star"
      aria-label={action + " · " + id}
      title={action}
      aria-pressed={watched}
      onClick={() => {
        const { watch } = get();
        set({
          watch: watch.includes(id)
            ? watch.filter((v) => v !== id)
            : [...watch, id],
        });
      }}
    >
      <Star size={16} fill={watched ? "currentColor" : "none"} />
    </button>
  );
}
