import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { addComment } from '@/lib/services/commentService';

export const POST = withPermission(async (request, context, authUser) => {
  await connectDB();

  const { id } = await context.params;
  const { message } = await request.json();

  try {
    const comment = await addComment(id, message, authUser);

    if (!comment) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : 'Failed to add comment';
    return NextResponse.json({ error: errMessage }, { status: 400 });
  }
}, PERMISSIONS.TICKET_VIEW);
