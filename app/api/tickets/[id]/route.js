import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission, withAuthUser } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { getTicketById, updateTicket, deleteTicket } from '@/lib/services/ticketService';
import { ForbiddenError } from '@/lib/auth/errors';
import { handleAuthError } from '@/lib/auth/handleAuthError';

export const GET = withPermission(async (_request, context) => {
  await connectDB();

  const { id } = await context.params;
  const ticket = await getTicketById(id);

  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  return NextResponse.json(ticket, { status: 200 });
}, PERMISSIONS.TICKET_VIEW);

export const PATCH = withAuthUser(async (request, context, authUser) => {
  await connectDB();

  const { id } = await context.params;
  const body = await request.json();

  try {
    const ticket = await updateTicket(id, body, authUser);
    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }
    return NextResponse.json(ticket, { status: 200 });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return handleAuthError(error);
    }
    const message = error instanceof Error ? error.message : 'Failed to update ticket';
    return NextResponse.json({ error: message }, { status: 400 });
  }
});

export const DELETE = withPermission(async (_request, context) => {
  await connectDB();

  const { id } = await context.params;
  const deleted = await deleteTicket(id);

  if (!deleted) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}, PERMISSIONS.TICKET_DELETE);
