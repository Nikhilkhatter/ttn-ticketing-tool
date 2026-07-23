import jwt from 'jsonwebtoken';
import {
  api,
  createTicket,
  hasIntegrationEnv,
  login,
  patchTicket,
} from '../helpers/api.js';

const describeIntegration = hasIntegrationEnv() ? describe : describe.skip;

describeIntegration('Tickets API integration', () => {
  let adminToken;

  beforeAll(async () => {
    adminToken = await login('admin@test.com', 'password123');
  });

  describe('authentication', () => {
    it('GET /api/tickets returns 401 without Bearer token', async () => {
      const { status, data } = await api('/api/tickets');
      expect(status).toBe(401);
      expect(data.error).toBeTruthy();
    });

    it('GET /api/tickets/:id returns 401 without Bearer token', async () => {
      const ticket = await createTicket(adminToken);
      const { status, data } = await api(`/api/tickets/${ticket.id}`);
      expect(status).toBe(401);
      expect(data.error).toBeTruthy();
    });

    it('returns 401 for expired access token', async () => {
      const expiredToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011', roleId: '507f1f77bcf86cd799439012', type: 'access' },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: '-1s' }
      );

      const { status, data } = await api('/api/tickets', { token: expiredToken });
      expect(status).toBe(401);
      expect(data.error).toBeTruthy();
    });

    it('GET /api/auth/me returns current user with role and permissions', async () => {
      const { status, data } = await api('/api/auth/me', { token: adminToken });
      expect(status).toBe(200);
      expect(data.user?.email).toBe('admin@test.com');
      expect(data.role?.name).toBe('ADMIN');
      expect(Array.isArray(data.permissions)).toBe(true);
      expect(data.permissions.length).toBeGreaterThan(0);
    });
  });

  describe('create ticket', () => {
    it('defaults to OPEN, MEDIUM, assignedTo=null', async () => {
      const ticket = await createTicket(adminToken, {
        title: 'Defaults test',
        description: 'Check defaults',
      });

      expect(ticket.status).toBe('OPEN');
      expect(ticket.priority).toBe('MEDIUM');
      expect(ticket.assignedTo).toBeNull();
    });

    it('rejects missing title', async () => {
      const { status, data } = await api('/api/tickets', {
        method: 'POST',
        token: adminToken,
        body: { description: 'No title' },
      });

      expect(status).toBe(400);
      expect(data.error).toMatch(/required/i);
    });

    it('rejects missing description', async () => {
      const { status, data } = await api('/api/tickets', {
        method: 'POST',
        token: adminToken,
        body: { title: 'No description' },
      });

      expect(status).toBe(400);
      expect(data.error).toMatch(/required/i);
    });

    it('rejects title over 150 characters', async () => {
      const { status, data } = await api('/api/tickets', {
        method: 'POST',
        token: adminToken,
        body: {
          title: 'x'.repeat(151),
          description: 'Valid description',
        },
      });

      expect(status).toBe(400);
      expect(data.error).toMatch(/150/);
    });
  });

  describe('update ticket', () => {
    it('rejects title modification after creation', async () => {
      const ticket = await createTicket(adminToken);
      const { status, data } = await patchTicket(adminToken, ticket.id, {
        title: 'New title',
      });

      expect(status).toBe(400);
      expect(data.error).toMatch(/cannot be modified/i);
    });

    it('rejects description modification after creation', async () => {
      const ticket = await createTicket(adminToken);
      const { status, data } = await patchTicket(adminToken, ticket.id, {
        description: 'New description',
      });

      expect(status).toBe(400);
      expect(data.error).toMatch(/cannot be modified/i);
    });
  });

  describe('list tickets', () => {
    const searchToken = `jest-search-${Date.now()}`;

    beforeAll(async () => {
      await createTicket(adminToken, {
        title: `${searchToken} alpha`,
        description: 'Pagination test ticket',
      });
      await createTicket(adminToken, {
        title: `${searchToken} beta`,
        description: 'Another pagination ticket',
      });
    });

    it('supports pagination with page and limit', async () => {
      const { status, data } = await api('/api/tickets?page=1&limit=1', {
        token: adminToken,
      });

      expect(status).toBe(200);
      expect(data.tickets).toHaveLength(1);
      expect(data.pagination.page).toBe(1);
      expect(data.pagination.limit).toBe(1);
      expect(data.pagination.total).toBeGreaterThanOrEqual(1);
    });

    it('defaults to updatedAt descending sort', async () => {
      const { status, data } = await api('/api/tickets?limit=5&sort=desc', {
        token: adminToken,
      });

      expect(status).toBe(200);
      expect(data.tickets.length).toBeGreaterThan(1);

      for (let i = 1; i < data.tickets.length; i += 1) {
        const prev = new Date(data.tickets[i - 1].updatedAt).getTime();
        const curr = new Date(data.tickets[i].updatedAt).getTime();
        expect(prev).toBeGreaterThanOrEqual(curr);
      }
    });

    it('filters by status', async () => {
      const ticket = await createTicket(adminToken);
      expect(ticket.status).toBe('OPEN');

      const { status, data } = await api('/api/tickets?status=OPEN&limit=100', {
        token: adminToken,
      });

      expect(status).toBe(200);
      expect(data.tickets.some((t) => t.id === ticket.id)).toBe(true);
      expect(data.tickets.every((t) => t.status === 'OPEN')).toBe(true);
    });

    it('searches by title keyword', async () => {
      const { status, data } = await api(`/api/tickets?search=${encodeURIComponent(searchToken)}`, {
        token: adminToken,
      });

      expect(status).toBe(200);
      expect(data.tickets.length).toBeGreaterThanOrEqual(2);
      expect(
        data.tickets.every(
          (t) =>
            t.title.includes(searchToken) || t.description.includes(searchToken)
        )
      ).toBe(true);
    });

    it('GET /api/tickets/:id includes comments array', async () => {
      const ticket = await createTicket(adminToken);

      await api(`/api/tickets/${ticket.id}/comments`, {
        method: 'POST',
        token: adminToken,
        body: { message: 'Jest integration comment' },
      });

      const { status, data } = await api(`/api/tickets/${ticket.id}`, {
        token: adminToken,
      });

      expect(status).toBe(200);
      expect(Array.isArray(data.comments)).toBe(true);
      expect(data.comments.some((c) => c.message === 'Jest integration comment')).toBe(true);
    });
  });
});
