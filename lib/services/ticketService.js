import mongoose from 'mongoose';
import Ticket from '@/lib/models/Ticket';
import Comment from '@/lib/models/Comment';
import User from '@/lib/models/User';
import { validateTransition } from '@/lib/services/stateMachine';
import { canUpdateTicket } from '@/lib/auth/permissionHelpers';
import { ForbiddenError } from '@/lib/auth/errors';

function formatUserRef(user) {
  if (!user) return null;
  if (typeof user === 'object' && user.name) {
    return { id: user._id?.toString() || user.id, name: user.name };
  }
  return { id: user.toString() };
}

function formatTicket(ticket) {
  const obj = ticket.toJSON ? ticket.toJSON() : ticket;
  return {
    ...obj,
    assignedTo: formatUserRef(ticket.assignedTo),
    createdBy: formatUserRef(ticket.createdBy),
    updatedBy: formatUserRef(ticket.updatedBy),
  };
}

function buildSearchFilter(search) {
  if (!search?.trim()) {
    return {};
  }

  const term = search.trim();
  const conditions = [
    { title: { $regex: term, $options: 'i' } },
    { description: { $regex: term, $options: 'i' } },
  ];

  if (mongoose.Types.ObjectId.isValid(term)) {
    conditions.push({ _id: new mongoose.Types.ObjectId(term) });
  }

  return { $or: conditions };
}

export async function listTickets({ page = 1, limit = 20, sort = 'desc', status, search }) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safePage = Math.max(page, 1);
  const skip = (safePage - 1) * safeLimit;
  const sortOrder = sort === 'asc' ? 1 : -1;

  const filter = {
    ...buildSearchFilter(search),
    ...(status ? { status } : {}),
  };

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort({ updatedAt: sortOrder })
      .skip(skip)
      .limit(safeLimit)
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .populate('assignedTo', 'name'),
    Ticket.countDocuments(filter),
  ]);

  return {
    tickets: tickets.map(formatTicket),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

export async function getTicketById(id) {
  const ticket = await Ticket.findById(id)
    .populate('createdBy', 'name')
    .populate('updatedBy', 'name')
    .populate('assignedTo', 'name');

  if (!ticket) {
    return null;
  }

  const comments = await Comment.find({ ticketId: ticket._id })
    .sort({ createdAt: 1 })
    .populate('createdBy', 'name');

  return {
    ...formatTicket(ticket),
    comments: comments.map((comment) => {
      const obj = comment.toJSON();
      return {
        ...obj,
        createdBy: formatUserRef(comment.createdBy),
      };
    }),
  };
}

export async function createTicket({ title, description, priority }, authUser) {
  if (!title?.trim() || !description?.trim()) {
    throw new Error('Title and description are required');
  }

  if (title.trim().length > 150) {
    throw new Error('Title must be at most 150 characters');
  }

  if (description.trim().length > 2000) {
    throw new Error('Description must be at most 2000 characters');
  }

  const validPriorities = ['LOW', 'MEDIUM', 'HIGH'];
  const ticketPriority = priority && validPriorities.includes(priority) ? priority : 'MEDIUM';

  const ticket = await Ticket.create({
    title: title.trim(),
    description: description.trim(),
    priority: ticketPriority,
    status: 'OPEN',
    assignedTo: null,
    createdBy: authUser._id,
    updatedBy: authUser._id,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await ticket.populate([
    { path: 'createdBy', select: 'name' },
    { path: 'updatedBy', select: 'name' },
    { path: 'assignedTo', select: 'name' },
  ]);

  return formatTicket(ticket);
}

export async function updateTicket(id, body, authUser) {
  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return null;
  }

  if (!canUpdateTicket(authUser, ticket)) {
    throw new ForbiddenError();
  }

  if (body.title !== undefined || body.description !== undefined) {
    throw new Error('Title and description cannot be modified after creation');
  }

  const updates = {};

  if (body.priority !== undefined) {
    const validPriorities = ['LOW', 'MEDIUM', 'HIGH'];
    if (!validPriorities.includes(body.priority)) {
      throw new Error('Invalid priority value');
    }
    updates.priority = body.priority;
  }

  if (body.status !== undefined) {
    validateTransition(ticket.status, body.status);
    updates.status = body.status;
  }

  if (body.assignedTo !== undefined) {
    if (body.assignedTo === null) {
      updates.assignedTo = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(body.assignedTo)) {
        throw new Error('Invalid assignedTo user id');
      }
      const assignee = await User.findById(body.assignedTo);
      if (!assignee) {
        throw new Error('Assigned user not found');
      }
      updates.assignedTo = assignee._id;
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new Error('No valid fields to update');
  }

  updates.updatedBy = authUser._id;
  updates.updatedAt = new Date();

  Object.assign(ticket, updates);
  await ticket.save();

  await ticket.populate([
    { path: 'createdBy', select: 'name' },
    { path: 'updatedBy', select: 'name' },
    { path: 'assignedTo', select: 'name' },
  ]);

  return formatTicket(ticket);
}

export async function deleteTicket(id) {
  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return false;
  }

  await Comment.deleteMany({ ticketId: ticket._id });
  await ticket.deleteOne();
  return true;
}
