import React from 'react';
import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useAuth } from '../contexts/AuthContext';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const { register, loading, error: authError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await register(email, password, displayName);
      navigate({ to: '/' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed');
    }
  };

  return (
    <main style={{ padding: '1rem', maxWidth: '400px', margin: '0 auto' }}>
      <h1 style={{ 
        fontFamily: 'var(--font-heading)', 
        color: 'var(--color-deep-green)',
        marginBottom: '1.5rem'
      }}>
        Create Account
      </h1>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label htmlFor="display-name" style={{ 
            fontFamily: 'var(--font-body)', 
            fontWeight: 500,
            marginBottom: '0.25rem'
          }}>
            Display Name
          </label>
          <input
            id="display-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            disabled={loading}
            placeholder="Your name"
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-warm-grey)',
              fontFamily: 'var(--font-body)',
            }}
          />
        </div>
        
        <div>
          <label htmlFor="email" style={{ 
            fontFamily: 'var(--font-body)', 
            fontWeight: 500,
            marginBottom: '0.25rem'
          }}>
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
            placeholder="you@example.com"
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-warm-grey)',
              fontFamily: 'var(--font-body)',
            }}
          />
        </div>
        
        <div>
          <label htmlFor="password" style={{ 
            fontFamily: 'var(--font-body)', 
            fontWeight: 500,
            marginBottom: '0.25rem'
          }}>
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
            placeholder="At least 8 characters"
            minLength={8}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-warm-grey)',
              fontFamily: 'var(--font-body)',
            }}
          />
        </div>
        
        {error && (
          <div style={{ 
            color: '#c0392b', 
            fontFamily: 'var(--font-body)',
            fontSize: '0.875rem'
          }}>
            {error}
          </div>
        )}
        
        {authError && (
          <div style={{ 
            color: '#c0392b', 
            fontFamily: 'var(--font-body)',
            fontSize: '0.875rem'
          }}>
            {authError}
          </div>
        )}
        
        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: 'var(--color-deep-green)',
            color: 'white',
            padding: '0.75rem 1.5rem',
            borderRadius: 'var(--radius-md)',
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>
      
      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <span style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>
          Already have an account?{' '}
        </span>
        <Link to="/login" style={{ 
          fontFamily: 'var(--font-body)',
          color: 'var(--color-deep-green)',
          fontWeight: 500
        }}>
          Sign in
        </Link>
      </div>
    </main>
  );
}