interface RecipeCardProps {
  title: string;
  description?: string;
  ingredientsAvailable?: number;
  totalIngredients?: number;
  prepTime?: string;
  servings?: number;
  imageUrl?: string;
  onCite?: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function RecipeCard({
  title,
  description,
  ingredientsAvailable,
  totalIngredients,
  prepTime,
  servings,
  imageUrl,
  onCite,
  disabled = false,
  loading = false,
}: RecipeCardProps) {
  const availabilityPercent = totalIngredients && totalIngredients > 0
    ? Math.round(((ingredientsAvailable || 0) / totalIngredients) * 100)
    : 0;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      padding: '1rem',
      borderRadius: 'var(--radius-lg)',
      backgroundColor: 'white',
      border: '1px solid var(--color-soft-sage)',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
    }}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={title}
          style={{
            width: '100%',
            height: '120px',
            objectFit: 'cover',
            borderRadius: 'var(--radius-md)',
          }}
        />
      ) : (
        <div style={{
          width: '100%',
          height: '120px',
          backgroundColor: 'var(--color-warm-cream)',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-warm-grey)',
        }}>
          🍽️
        </div>
      )}
      <div style={{ flex: 1 }}>
        <h3 style={{
          fontFamily: 'var(--font-heading)',
          color: 'var(--color-deep-brown)',
          margin: '0 0 0.5rem 0',
          fontSize: '1.125rem',
        }}>
          {title}
        </h3>
        {description && (
          <p style={{
            fontFamily: 'var(--font-body)',
            color: 'var(--color-warm-grey)',
            margin: '0 0 0.75rem 0',
            fontSize: '0.875rem',
          }}>
            {description}
          </p>
        )}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.8125rem',
          color: 'var(--color-warm-grey)',
        }}>
          {prepTime && <span>⏱ {prepTime} prep</span>}
          {servings && <span>🍽 {servings} servings</span>}
          {totalIngredients && (
            <span>
              🛒 {availabilityPercent}% available
              {ingredientsAvailable !== undefined && ` (${ingredientsAvailable}/${totalIngredients})`}
            </span>
          )}
        </div>
      </div>
      {onCite && (
        <button
          onClick={onCite}
          disabled={disabled || loading}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: disabled || loading ? '#E6EBD7' : 'var(--color-deep-green)',
            color: 'white',
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            fontSize: '1rem',
            cursor: disabled || loading ? 'not-allowed' : 'pointer',
            opacity: disabled || loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Adding...' : 'Add to Shopping List'}
        </button>
      )}
    </div>
  );
}