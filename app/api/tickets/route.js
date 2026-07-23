import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { listTickets, createTicket } from '@/lib/services/ticketService';

export const GET = withPermission(async (request) => {
  await connectDB();

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get('page') || 1);
  const limit = Number(searchParams.get('limit') || 20);
  const sort = searchParams.get('sort') || 'desc';
  const status = searchParams.get('status') || undefined;
  const search = searchParams.get('search') || undefined;

  const validStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED'];
  if (status && !validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Invalid status filter' }, { status: 400 });
  }

  if (sort !== 'asc' && sort !== 'desc') {
    return NextResponse.json({ error: 'Invalid sort parameter' }, { status: 400 });
  }

  const result = await listTickets({ page, limit, sort, status, search });
  return NextResponse.json(result, { status: 200 });
}, PERMISSIONS.TICKET_VIEW);

export const POST = withPermission(async (request, _context, authUser) => {
  await connectDB();

  const body = await request.json();

  try {
    const ticket = await createTicket(body, authUser);
    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create ticket';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}, PERMISSIONS.TICKET_CREATE);
