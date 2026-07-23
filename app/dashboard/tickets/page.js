'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { getTickets, createTicket } from '@/lib/api/client';
import { PERMISSIONS } from '@/lib/constants/permissions';
import PermissionGate from '@/components/PermissionGate';
import TicketFilters from '@/components/tickets/TicketFilters';
import TicketTable from '@/components/tickets/TicketTable';
import Pagination from '@/components/tickets/Pagination';
import CreateTicketForm from '@/components/tickets/CreateTicketForm';

export default function TicketListPage() {
  const { apiFetch } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTickets(apiFetch, {
        page,
        limit: 20,
        sort: 'desc',
        status: status || undefined,
        search: debouncedSearch || undefined,
      });
      setTickets(data.tickets);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, status, debouncedSearch]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  async function handleCreate(body) {
    const ticket = await createTicket(apiFetch, body);
    setShowCreateModal(false);
    router.push(`/dashboard/tickets/${ticket.id}`);
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Tickets</h1>
          <p className="muted">Search, filter, and manage support tickets</p>
        </div>
        <PermissionGate permission={PERMISSIONS.TICKET_CREATE}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            Create ticket
          </button>
        </PermissionGate>
      </div>

      <TicketFilters
        search={search}
        status={status}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
      />

      {error ? <div className="alert alert-error">{error}</div> : null}
      {loading ? <p className="muted">Loading tickets…</p> : <TicketTable tickets={tickets} />}
      <Pagination pagination={pagination} onPageChange={setPage} />

      {showCreateModal ? (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <h2>Create ticket</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowCreateModal(false)}
              >
                Close
              </button>
            </div>
            <CreateTicketForm
              onSubmit={handleCreate}
              onCancel={() => setShowCreateModal(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
