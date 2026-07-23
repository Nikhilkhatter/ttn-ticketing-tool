import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withAuthUser } from '@/lib/auth/withPermission';
import { deleteComment } from '@/lib/services/commentService';
import { ForbiddenError } from '@/lib/auth/errors';
import { handleAuthError } from '@/lib/auth/handleAuthError';

export const DELETE = withAuthUser(async (_request, context, authUser) => {
  await connectDB();

  const { id, commentId } = await context.params;

  try {
    const result = await deleteComment(id, commentId, authUser);

    if (result.status === 'ticket_not_found') {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    if (result.status === 'comment_not_found') {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return handleAuthError(error);
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});
