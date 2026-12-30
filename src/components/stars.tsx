import { Icon } from "@/components/icons";

export function Stars({ average, count, className = "" }: { average: number; count?: number; className?: string }) {
  const score = average.toFixed(1).replace(/\.0$/, "");
  return (
    <p className={`flex items-center gap-1 text-sm ${className}`}>
      <span className="flex text-accent" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => <Icon key={star} name="star" className="size-4" filled={average >= star - 0.25} />)}
      </span>
      <span className="sr-only">{score} out of 5</span>
      {count !== undefined && <span className="text-muted">{score} from {count} {count === 1 ? "review" : "reviews"}</span>}
    </p>
  );
}
