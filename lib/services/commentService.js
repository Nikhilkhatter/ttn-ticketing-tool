import Ticket from '@/lib/models/Ticket';
import Comment from '@/lib/models/Comment';
import { canDeleteComment } from '@/lib/auth/permissionHelpers';
import { ForbiddenError } from '@/lib/auth/errors';

function formatUserRef(user) {
  if (!user) return null;
  if (typeof user === 'object' && user.name) {
    return { id: user._id?.toString() || user.id, name: user.name };
  }
  return { id: user.toString() };
}

function formatComment(comment) {
  const obj = comment.toJSON ? comment.toJSON() : comment;
  return {
    ...obj,
    ticketId: comment.ticketId?.toString() || obj.ticketId,
    createdBy: formatUserRef(comment.createdBy),
  };
}

function validateMessage(message) {
  if (!message?.trim()) {
    throw new Error('Message is required');
  }

  const trimmed = message.trim();

  if (trimmed.length > 2000) {
    throw new Error('Message must be at most 2000 characters');
  }

  return trimmed;
}

async function bumpTicketAudit(ticket, authUser) {
  ticket.updatedBy = authUser._id;
  ticket.updatedAt = new Date();
  await ticket.save();
}

export async function addComment(ticketId, message, authUser) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    return null;
  }

  const trimmed = validateMessage(message);

  const comment = await Comment.create({
    ticketId: ticket._id,
    message: trimmed,
    createdBy: authUser._id,
    createdAt: new Date(),
  });

  await bumpTicketAudit(ticket, authUser);
  await comment.populate('createdBy', 'name');

  return formatComment(comment);
}

export async function deleteComment(ticketId, commentId, authUser) {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    return { status: 'ticket_not_found' };
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    return { status: 'comment_not_found' };
  }

  if (comment.ticketId.toString() !== ticket._id.toString()) {
    return { status: 'comment_not_found' };
  }

  if (!canDeleteComment(authUser, comment)) {
    throw new ForbiddenError();
  }

  await comment.deleteOne();
  await bumpTicketAudit(ticket, authUser);

  return { status: 'deleted' };
}
