'use client';

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

export default function TicketMeta({ ticket }) {
  return (
    <section className="card">
      <h2>{ticket.title}</h2>
      <p className="ticket-description">{ticket.description}</p>
      <p className="field-hint">
        Title and description cannot be changed after creation. Use comments for corrections or
        updates.
      </p>
      <dl className="meta-grid">
        <div>
          <dt>Created by</dt>
          <dd>{ticket.createdBy?.name || '—'}</dd>
        </div>
        <div>
          <dt>Created at</dt>
          <dd>{formatDate(ticket.createdAt)}</dd>
        </div>
        <div>
          <dt>Last updated by</dt>
          <dd>{ticket.updatedBy?.name || '—'}</dd>
        </div>
        <div>
          <dt>Last updated at</dt>
          <dd>{formatDate(ticket.updatedAt)}</dd>
        </div>
      </dl>
    </section>
  );
}
