'use client';

const STATUSES = ['', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED'];

export default function TicketFilters({ search, status, onSearchChange, onStatusChange }) {
  return (
    <div className="ticket-filters">
      <label className="form-field">
        <span>Search</span>
        <input
          type="search"
          placeholder="Search by title, description, or ID"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </label>
      <label className="form-field">
        <span>Status</span>
        <select value={status} onChange={(e) => onStatusChange(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.filter(Boolean).map((value) => (
            <option key={value} value={value}>
              {value.replace('_', ' ')}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
