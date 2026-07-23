import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import User from '@/lib/models/User';
import { hashPassword } from '@/lib/auth/password';
import { issueAuthSession } from '@/lib/auth/session';
import { setRefreshCookie } from '@/lib/auth/cookies';

function validateRegisterBody(body) {
  const errors = {};

  if (!body.name?.trim()) {
    errors.name = 'Name is required';
  }

  if (!body.email?.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    errors.email = 'Email is invalid';
  }

  if (!body.password) {
    errors.password = 'Password is required';
  } else if (body.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }

  return errors;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const errors = validateRegisterBody(body);

    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ error: 'Validation failed', details: errors }, { status: 400 });
    }

    await connectDB();

    const email = body.email.trim().toLowerCase();
    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }

    const passwordHash = await hashPassword(body.password);
    const user = await User.create({
      name: body.name.trim(),
      email,
      passwordHash,
      role: 'AGENT',
    });

    const { plainRefresh, ...session } = await issueAuthSession(user);
    const response = NextResponse.json(session, { status: 201 });
    setRefreshCookie(response, plainRefresh);
    return response;
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
