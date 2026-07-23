'use client';

import { useState } from 'react';

export default function CommentForm({ onSubmit }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmed = message.trim();
    if (!trimmed) {
      setError('Message is required');
      return;
    }
    if (trimmed.length > 2000) {
      setError('Message must be at most 2000 characters');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(trimmed);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <label className="form-field">
        <span>Add comment</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Write an update or clarification…"
        />
        <span className="field-hint">{message.length}/2000</span>
        {error ? <span className="field-error">{error}</span> : null}
      </label>
      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Posting…' : 'Post comment'}
      </button>
    </form>
  );
}
