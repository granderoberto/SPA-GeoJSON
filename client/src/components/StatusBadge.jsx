import React from 'react';

function StatusBadge({ status }) {
  const isOk = status === 'ok';
  return (
    <span className={isOk ? 'status-badge status-ok' : 'status-badge status-error'}>
      {isOk ? 'OK' : 'ERRORE'}
    </span>
  );
}

export default StatusBadge;
