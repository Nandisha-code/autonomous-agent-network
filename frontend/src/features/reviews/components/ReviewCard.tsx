import { Star } from "lucide-react";
import { BaseCard } from "../../../components/global/cards/BaseCard";
export function ReviewCard({
  author,
  agent,
  text,
  rating,
}: {
  author: string;
  agent: string;
  text: string;
  rating: number;
}) {
  return (
    <BaseCard className="review-card">
      <div className="card-row">
        <div className="review-author">
          <span className="top-avatar">{author.slice(0, 1)}</span>
          <div>
            <strong>{author}</strong>
            <small>Reviewed {agent}</small>
          </div>
        </div>
        <div className="stars">
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              size={13}
              fill={i < rating ? "currentColor" : "none"}
            />
          ))}
        </div>
      </div>
      <p>“{text}”</p>
    </BaseCard>
  );
}
