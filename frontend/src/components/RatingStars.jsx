import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, size = 16, interactive = false, onChange }) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className="row" style={{ gap: 3, flexWrap: 'nowrap' }}>
      {stars.map((star) => {
        const filled = star <= Math.round(rating);
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              aria-label={`Rate ${star} stars`}
              style={{ background: 'none', border: 'none', padding: 2, display: 'inline-flex' }}
            >
              <Star
                size={size}
                fill={filled ? '#f59e0b' : 'none'}
                color={filled ? '#f59e0b' : '#cbd5e1'}
              />
            </button>
          );
        }
        return (
          <Star
            key={star}
            size={size}
            fill={filled ? '#f59e0b' : 'none'}
            color={filled ? '#f59e0b' : '#cbd5e1'}
          />
        );
      })}
    </div>
  );
}
