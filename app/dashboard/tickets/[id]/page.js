'use client';

import { use } from 'react';
import TicketDetail from '@/components/tickets/TicketDetail';

export default function TicketDetailPage({ params }) {
  const { id } = use(params);
  return <TicketDetail ticketId={id} />;
}
