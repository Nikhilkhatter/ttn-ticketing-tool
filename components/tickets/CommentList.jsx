'use client';

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

export default function CommentList({ comments, canDelete, onDelete, deletingId }) {
  if (!comments?.length) {
    return <p className="empty-state">No comments yet.</p>;
  }

  return (
    <ul className="comment-list">
      {comments.map((comment) => (
        <li key={comment.id} className="comment-item">
          <div className="comment-item__header">
            <strong>{comment.createdBy?.name || 'Unknown'}</strong>
            <span className="muted">{formatDate(comment.createdAt)}</span>
          </div>
          <p>{comment.message}</p>
          {canDelete(comment) ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={deletingId === comment.id}
              onClick={() => onDelete(comment.id)}
            >
              {deletingId === comment.id ? 'Deleting…' : 'Delete'}
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
