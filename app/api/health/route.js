import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db/connect';

export async function GET() {
  try {
    await connectDB();

    if (mongoose.connection.readyState === 1) {
      return NextResponse.json({ status: 'ok', database: 'connected' }, { status: 200 });
    }

    return NextResponse.json({ status: 'error', database: 'disconnected' }, { status: 503 });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({ status: 'error', database: 'disconnected' }, { status: 503 });
  }
}
