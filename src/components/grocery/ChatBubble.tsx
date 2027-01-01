interface ChatBubbleProps {
  role: 'user' | 'assistant';
  text: string;
  timestamp?: string;
  showTimestamp?: boolean;
}

export function ChatBubble({
  role,
  text,
  timestamp,
  showTimestamp = false,
}: ChatBubbleProps) {
  const isUser = role === 'user';

  return (
    <div style={{
      alignSelf: isUser ? 'flex-end' : 'flex-start',
      maxWidth: '85%',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.25rem',
    }}>
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: isUser ? '1rem 0 1rem 1rem' : '0 1rem 1rem 1rem',
        backgroundColor: isUser ? 'var(--color-deep-green)' : 'white',
        color: isUser ? 'white' : 'var(--color-dark-brown)',
        border: isUser ? 'none' : '1px solid var(--color-soft-sage)',
        fontFamily: 'var(--font-body)',
        fontSize: '0.9375rem',
        lineHeight: 1.5,
        wordBreak: 'break-word',
      }}>
        {text.split('\n').map((line, i) => (
          <span key={i}>
            {line}
            {i < text.split('\n').length - 1 && '\n'}
          </span>
        ))}
      </div>
      {showTimestamp && timestamp && (
        <span style={{
          fontSize: '0.625rem',
          color: 'var(--color-warm-grey)',
          alignSelf: isUser ? 'flex-end' : 'flex-start',
        }}>
          {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      )}
    </div>
  );
}