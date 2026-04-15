import React from 'react';

function PageHeader({ title, subtitle, description }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {subtitle ? <p className="subtitle">{subtitle}</p> : null}
      {description ? <p className="detail">{description}</p> : null}
    </header>
  );
}

export default PageHeader;