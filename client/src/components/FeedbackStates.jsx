import React from 'react';

function AlertMessage({ message, variant = 'error', id }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className={variant === 'error' ? 'alert alert-error' : 'alert alert-info'}
      role="status"
      aria-live="polite"
    >
      {message}
    </p>
  );
}

function LoadingState({ message = 'Caricamento in corso...' }) {
  return (
    <p className="alert alert-info" role="status" aria-live="polite">
      {message}
    </p>
  );
}

function EmptyState({ message }) {
  return (
    <p className="detail" role="status" aria-live="polite">
      {message}
    </p>
  );
}

export { AlertMessage, LoadingState, EmptyState };