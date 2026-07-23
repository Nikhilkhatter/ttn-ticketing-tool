'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAllowedTransitions } from '@/lib/services/stateMachine';

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

function draftFromTicket(ticket) {
  return {
    status: ticket.status,
    priority: ticket.priority,
    assignedTo: ticket.assignedTo?.id || '',
  };
}

export default function TicketEditPanel({
  ticket,
  assignees,
  canEdit,
  fieldErrors,
  onSave,
  saving,
}) {
  const [draft, setDraft] = useState(() => draftFromTicket(ticket));

  useEffect(() => {
    setDraft(draftFromTicket(ticket));
  }, [ticket.id, ticket.status, ticket.priority, ticket.assignedTo?.id, ticket.updatedAt]);

  const statusOptions = useMemo(() => {
    const options = [
      ticket.status,
      ...getAllowedTransitions(ticket.status).filter((s) => s !== ticket.status),
    ];
    if (!options.includes(draft.status)) {
      options.push(draft.status);
    }
    return options;
  }, [ticket.status, draft.status]);

  const hasChanges = useMemo(() => {
    const savedAssignee = ticket.assignedTo?.id || '';
    return (
      draft.status !== ticket.status ||
      draft.priority !== ticket.priority ||
      draft.assignedTo !== savedAssignee
    );
  }, [draft, ticket]);

  if (!canEdit) {
    return (
      <section className="card">
        <h3>Ticket fields</h3>
        <p className="muted">You do not have permission to update this ticket.</p>
        <dl className="meta-grid">
          <div>
            <dt>Status</dt>
            <dd>{ticket.status.replace('_', ' ')}</dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>{ticket.priority}</dd>
          </div>
          <div>
            <dt>Assignee</dt>
            <dd>{ticket.assignedTo?.name || 'Unassigned'}</dd>
          </div>
        </dl>
      </section>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      await onSave({
        status: draft.status,
        priority: draft.priority,
        assignedTo: draft.assignedTo || null,
      });
    } catch {
      // Errors shown via fieldErrors and toast
    }
  }

  function handleCancel() {
    setDraft(draftFromTicket(ticket));
  }

  return (
    <section className="card">
      <h3>Update ticket</h3>
      <p className="field-hint">Change fields below, then click Save changes.</p>

      <form onSubmit={handleSubmit} className="form">
        <div className="edit-grid">
          <label className="form-field">
            <span>Status</span>
            <select
              value={draft.status}
              disabled={saving}
              onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))}
            >
              {statusOptions.map((value) => (
                <option key={value} value={value}>
                  {value.replace('_', ' ')}
                </option>
              ))}
            </select>
            {fieldErrors.status ? <span className="field-error">{fieldErrors.status}</span> : null}
          </label>

          <label className="form-field">
            <span>Priority</span>
            <select
              value={draft.priority}
              disabled={saving}
              onChange={(e) => setDraft((prev) => ({ ...prev, priority: e.target.value }))}
            >
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            {fieldErrors.priority ? <span className="field-error">{fieldErrors.priority}</span> : null}
          </label>

          <label className="form-field">
            <span>Assignee</span>
            <select
              value={draft.assignedTo}
              disabled={saving}
              onChange={(e) => setDraft((prev) => ({ ...prev, assignedTo: e.target.value }))}
            >
              <option value="">Unassigned</option>
              {assignees.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
            {fieldErrors.assignedTo ? (
              <span className="field-error">{fieldErrors.assignedTo}</span>
            ) : null}
          </label>
        </div>

        {fieldErrors.form ? <span className="field-error">{fieldErrors.form}</span> : null}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCancel}
            disabled={saving || !hasChanges}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !hasChanges}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
