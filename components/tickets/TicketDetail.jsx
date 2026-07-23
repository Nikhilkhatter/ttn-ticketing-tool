'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  getTicket,
  patchTicket,
  deleteTicket,
  addComment,
  deleteComment,
  getAssignees,
} from '@/lib/api/client';
import { canUpdateTicket, canDeleteComment } from '@/lib/auth/clientTicketHelpers';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { useToast } from '@/hooks/useToast';
import { isApiError } from '@/lib/api/errors';
import PermissionGate from '@/components/PermissionGate';
import TicketMeta from '@/components/tickets/TicketMeta';
import TicketEditPanel from '@/components/tickets/TicketEditPanel';
import CommentList from '@/components/tickets/CommentList';
import CommentForm from '@/components/tickets/CommentForm';

export default function TicketDetailPage({ ticketId }) {
  const { apiFetch, user, permissions } = useAuth();
  const { showToast, dismissToast } = useToast();
  const router = useRouter();
  const [ticket, setTicket] = useState(null);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savingTicket, setSavingTicket] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [deletingTicket, setDeletingTicket] = useState(false);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const data = await getTicket(apiFetch, ticketId);
      setTicket(data);

      if (canUpdateTicket(permissions, user, data)) {
        const assigneeData = await getAssignees(apiFetch);
        setAssignees(assigneeData.users || []);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load ticket';
      if (message.toLowerCase().includes('not found')) {
        setNotFound(true);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch, ticketId, permissions, user]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  async function handleSaveTicket(updates) {
    setFieldErrors({});
    setSavingTicket(true);

    const body = {};
    if (updates.status !== ticket.status) {
      body.status = updates.status;
    }
    if (updates.priority !== ticket.priority) {
      body.priority = updates.priority;
    }
    const savedAssignee = ticket.assignedTo?.id || null;
    const nextAssignee = updates.assignedTo || null;
    if (nextAssignee !== savedAssignee) {
      body.assignedTo = nextAssignee;
    }

    if (Object.keys(body).length === 0) {
      setSavingTicket(false);
      return;
    }

    const toastId = showToast('Saving ticket…', { type: 'loading', persist: true });

    try {
      const updated = await patchTicket(apiFetch, ticketId, body);
      setTicket((prev) => ({ ...prev, ...updated, comments: prev?.comments || updated.comments }));
      dismissToast(toastId);
      showToast('Ticket updated successfully.', { type: 'success' });
    } catch (err) {
      const permissionsChanged = isApiError(err) && err.permissionsSynced;
      const message = permissionsChanged
        ? 'Your permissions have changed. You can no longer update this ticket.'
        : err instanceof Error
          ? err.message
          : 'Update failed';
      setFieldErrors({ form: message });
      dismissToast(toastId);
      showToast(message, { type: 'error', duration: 6000 });
      if (permissionsChanged) {
        await loadTicket();
      }
      throw err;
    } finally {
      setSavingTicket(false);
    }
  }

  async function handleAddComment(message) {
    await addComment(apiFetch, ticketId, message);
    await loadTicket();
  }

  async function handleDeleteComment(commentId) {
    setDeletingId(commentId);
    try {
      await deleteComment(apiFetch, ticketId, commentId);
      await loadTicket();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete comment');
    } finally {
      setDeletingId('');
    }
  }

  async function handleDeleteTicket() {
    if (!window.confirm('Delete this ticket permanently?')) return;

    setDeletingTicket(true);
    try {
      await deleteTicket(apiFetch, ticketId);
      router.push('/dashboard/tickets');
    } catch (err) {
      const permissionsChanged = isApiError(err) && err.permissionsSynced;
      const message = permissionsChanged
        ? 'Your permissions have changed. You can no longer delete tickets.'
        : err instanceof Error
          ? err.message
          : 'Failed to delete ticket';
      setError(message);
      if (permissionsChanged) {
        await loadTicket();
      }
      setDeletingTicket(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <p className="muted">Loading ticket…</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page">
        <div className="alert alert-error">Ticket not found.</div>
        <Link href="/dashboard/tickets" className="btn btn-secondary">
          Back to tickets
        </Link>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="page">
        {error ? <div className="alert alert-error">{error}</div> : null}
      </div>
    );
  }

  const editable = canUpdateTicket(permissions, user, ticket);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link href="/dashboard/tickets" className="back-link">
            ← Back to tickets
          </Link>
          <h1>Ticket detail</h1>
        </div>
        <PermissionGate permission={PERMISSIONS.TICKET_DELETE}>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDeleteTicket}
            disabled={deletingTicket}
          >
            {deletingTicket ? 'Deleting…' : 'Delete ticket'}
          </button>
        </PermissionGate>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <TicketMeta ticket={ticket} />
      <TicketEditPanel
        ticket={ticket}
        assignees={assignees}
        canEdit={editable}
        fieldErrors={fieldErrors}
        onSave={handleSaveTicket}
        saving={savingTicket}
      />

      <section className="card">
        <h3>Comments</h3>
        <CommentList
          comments={ticket.comments}
          canDelete={(comment) => canDeleteComment(permissions, user, comment)}
          onDelete={handleDeleteComment}
          deletingId={deletingId}
        />
        <CommentForm onSubmit={handleAddComment} />
      </section>
    </div>
  );
}
