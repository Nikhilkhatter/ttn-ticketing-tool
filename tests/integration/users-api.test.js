import {
  api,
  hasIntegrationEnv,
  login,
} from '../helpers/api.js';

const describeIntegration = hasIntegrationEnv() ? describe : describe.skip;

async function findUserByEmail(token, email) {
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const { status, data } = await api(`/api/users?limit=100&page=${page}`, { token });
    if (status !== 200) {
      return null;
    }

    const found = data.users.find((user) => user.email === email);
    if (found) {
      return found;
    }

    totalPages = data.pagination?.totalPages || 1;
    page += 1;
  }

  return null;
}

describeIntegration('Users API integration', () => {
  let adminToken;
  let agentToken;

  beforeAll(async () => {
    adminToken = await login('admin@test.com', 'password123');
    agentToken = await login('agent@test.com', 'password123');
  });

  it('GET /api/roles returns roles for admin', async () => {
    const { status, data } = await api('/api/roles', { token: adminToken });
    expect(status).toBe(200);
    expect(Array.isArray(data.roles)).toBe(true);
    expect(data.roles.length).toBe(3);
    expect(data.roles.map((role) => role.name).sort()).toEqual(['ADMIN', 'AGENT', 'USER']);
  });

  it('GET /api/roles returns 403 for agent', async () => {
    const { status } = await api('/api/roles', { token: agentToken });
    expect(status).toBe(403);
  });

  it('PATCH /api/users/:id updates user role', async () => {
    const rolesResponse = await api('/api/roles', { token: adminToken });
    const userRole = rolesResponse.data.roles.find((role) => role.name === 'USER');
    const agentRole = rolesResponse.data.roles.find((role) => role.name === 'AGENT');

    const targetUser = await findUserByEmail(adminToken, 'user@test.com');
    expect(targetUser).toBeTruthy();

    const originalRoleId = targetUser.role.id;

    const patchToAgent = await api(`/api/users/${targetUser.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { roleId: agentRole.id },
    });
    expect(patchToAgent.status).toBe(200);
    expect(patchToAgent.data.role.name).toBe('AGENT');

    const patchBack = await api(`/api/users/${targetUser.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { roleId: originalRoleId || userRole.id },
    });
    expect(patchBack.status).toBe(200);
    expect(patchBack.data.role.name).toBe('USER');
  });

  it('PATCH /api/users/:id returns 403 for agent', async () => {
    const rolesResponse = await api('/api/roles', { token: adminToken });
    const userRole = rolesResponse.data.roles.find((role) => role.name === 'USER');

    const targetUser = await findUserByEmail(adminToken, 'user@test.com');
    expect(targetUser).toBeTruthy();

    const { status } = await api(`/api/users/${targetUser.id}`, {
      method: 'PATCH',
      token: agentToken,
      body: { roleId: userRole.id },
    });
    expect(status).toBe(403);
  });
});
