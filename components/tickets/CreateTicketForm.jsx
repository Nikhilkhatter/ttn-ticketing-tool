'use client';

import { useState } from 'react';

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

export default function CreateTicketForm({ onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const nextErrors = {};
    if (!title.trim()) {
      nextErrors.title = 'Title is required';
    } else if (title.trim().length > 150) {
      nextErrors.title = 'Title must be at most 150 characters';
    }
    if (!description.trim()) {
      nextErrors.description = 'Description is required';
    } else if (description.trim().length > 2000) {
      nextErrors.description = 'Description must be at most 2000 characters';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        priority,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <label className="form-field">
        <span>Title</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          required
        />
        {errors.title ? <span className="field-error">{errors.title}</span> : null}
      </label>

      <label className="form-field">
        <span>Description</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          maxLength={2000}
          required
        />
        <span className="field-hint">{description.length}/2000</span>
        {errors.description ? <span className="field-error">{errors.description}</span> : null}
      </label>

      <label className="form-field">
        <span>Priority</span>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create ticket'}
        </button>
      </div>
    </form>
  );
}
