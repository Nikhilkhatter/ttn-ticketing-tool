'use client';

import Link from 'next/link';

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function StatusBadge({ status }) {
  return <span className={`badge badge-status badge-${status.toLowerCase()}`}>{status.replace('_', ' ')}</span>;
}

function PriorityBadge({ priority }) {
  return <span className={`badge badge-priority badge-${priority.toLowerCase()}`}>{priority}</span>;
}

export default function TicketTable({ tickets }) {
  if (tickets.length === 0) {
    return <p className="empty-state">No tickets found.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="ticket-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Assignee</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>
                <Link href={`/dashboard/tickets/${ticket.id}`} className="ticket-link">
                  {ticket.title}
                </Link>
              </td>
              <td>
                <StatusBadge status={ticket.status} />
              </td>
              <td>
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td>{ticket.assignedTo?.name || 'Unassigned'}</td>
              <td>{formatDate(ticket.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
