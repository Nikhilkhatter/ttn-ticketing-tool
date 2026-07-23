import { NextResponse } from 'next/server';
import { AuthError, ForbiddenError } from './errors.js';

export function handleAuthError(error) {
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }

  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  console.error('Unexpected auth error:', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
