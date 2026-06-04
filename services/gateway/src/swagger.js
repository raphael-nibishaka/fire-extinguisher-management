/**
 * OpenAPI 3.0 specification for the IgnisSafe Pro FEMS API gateway.
 * Served as JSON at /api/docs.json and via Swagger UI at /api/docs.
 */

const bearerAuth = [{ bearerAuth: [] }]

const jsonBody = (example) => ({
  required: true,
  content: { 'application/json': { schema: { type: 'object', example } } },
})

const ok = { description: 'Successful response' }
const created = { description: 'Resource created' }
const unauthorized = { description: 'Authentication required' }

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'IgnisSafe Pro — Fire Extinguisher Management System API',
    version: '1.0.0',
    description:
      'RESTful microservices API for TZW LTD: user management, fire extinguisher lifecycle, inspections, maintenance, compliance and real-time reporting. All non-public routes require a Bearer access token.',
  },
  servers: [{ url: '/api', description: 'API gateway' }],
  tags: [
    { name: 'Auth', description: 'Registration, login, sessions and password management' },
    { name: 'Users', description: 'User profiles and account administration' },
    { name: 'Extinguishers', description: 'Fire extinguisher inventory lifecycle' },
    { name: 'Inspections', description: 'Inspection scheduling and results' },
    { name: 'Maintenance', description: 'Maintenance activity logging' },
    { name: 'Compliance', description: 'Compliance tracking' },
    { name: 'Reports', description: 'Real-time reporting and exports' },
    { name: 'Notifications', description: 'In-app notifications' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    '/health': {
      get: { tags: ['Auth'], summary: 'Gateway health check', responses: { 200: ok } },
    },

    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new standard user',
        requestBody: jsonBody({
          firstName: 'Jane',
          lastName: 'Doe',
          email: 'jane@example.com',
          password: 'Str0ngPass',
          passwordConfirmation: 'Str0ngPass',
        }),
        responses: { 201: created, 400: { description: 'Validation error' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate and receive access + refresh tokens',
        requestBody: jsonBody({ email: 'jane@example.com', password: 'Str0ngPass' }),
        responses: { 200: ok, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Exchange a refresh token for a new access token',
        requestBody: jsonBody({ refreshToken: '<token>' }),
        responses: { 200: ok, 401: unauthorized },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Invalidate the current session',
        security: bearerAuth,
        requestBody: jsonBody({ refreshToken: '<token>' }),
        responses: { 200: ok },
      },
    },
    '/auth/verify-email': {
      post: {
        tags: ['Auth'],
        summary: 'Verify an account email address',
        requestBody: jsonBody({ token: '<token>' }),
        responses: { 200: ok, 400: { description: 'Invalid or expired token' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a password reset email',
        requestBody: jsonBody({ email: 'jane@example.com' }),
        responses: { 200: ok },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password using a reset token',
        requestBody: jsonBody({ token: '<token>', password: 'New0Pass', passwordConfirmation: 'New0Pass' }),
        responses: { 200: ok, 400: { description: 'Invalid or expired token' } },
      },
    },
    '/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change password for the authenticated user',
        security: bearerAuth,
        requestBody: jsonBody({
          currentPassword: 'Str0ngPass',
          newPassword: 'New0Pass',
          passwordConfirmation: 'New0Pass',
        }),
        responses: { 200: ok, 400: { description: 'Current password incorrect' }, 401: unauthorized },
      },
    },

    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Get the authenticated user profile',
        security: bearerAuth,
        responses: { 200: ok, 401: unauthorized },
      },
      patch: {
        tags: ['Users'],
        summary: 'Update the authenticated user profile',
        security: bearerAuth,
        requestBody: jsonBody({ firstName: 'Jane', lastName: 'Doe', phoneNumber: '+250...' }),
        responses: { 200: ok, 401: unauthorized },
      },
    },
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'List users (admin)',
        security: bearerAuth,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: ok, 403: { description: 'Forbidden' } },
      },
    },

    '/extinguishers': {
      get: {
        tags: ['Extinguishers'],
        summary: 'List fire extinguishers (paginated)',
        security: bearerAuth,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search by serial or location' },
        ],
        responses: { 200: ok, 401: unauthorized },
      },
      post: {
        tags: ['Extinguishers'],
        summary: 'Register a new fire extinguisher',
        security: bearerAuth,
        requestBody: jsonBody({
          serialNumber: 'FE-0001',
          location: 'Main lobby',
          type: 'CO2',
          size: '5 lbs',
          status: 'active',
          installationDate: '2026-01-01T00:00:00.000Z',
          expiryDate: '2027-01-01T00:00:00.000Z',
        }),
        responses: { 201: created, 400: { description: 'Validation error' } },
      },
    },
    '/extinguishers/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      get: {
        tags: ['Extinguishers'],
        summary: 'Get extinguisher details by ID',
        security: bearerAuth,
        responses: { 200: ok, 404: { description: 'Not found' } },
      },
      patch: {
        tags: ['Extinguishers'],
        summary: 'Update extinguisher information',
        security: bearerAuth,
        requestBody: jsonBody({ location: 'Floor 2', status: 'under_maintenance' }),
        responses: { 200: ok, 404: { description: 'Not found' } },
      },
      delete: {
        tags: ['Extinguishers'],
        summary: 'Delete an extinguisher record',
        security: bearerAuth,
        responses: { 200: ok, 403: { description: 'Forbidden' }, 404: { description: 'Not found' } },
      },
    },

    '/inspections': {
      get: {
        tags: ['Inspections'],
        summary: 'List completed inspections (paginated)',
        security: bearerAuth,
        responses: { 200: ok, 401: unauthorized },
      },
      post: {
        tags: ['Inspections'],
        summary: 'Log an inspection result',
        security: bearerAuth,
        requestBody: jsonBody({
          extinguisherId: '<uuid>',
          inspectionDate: '2026-06-01T09:00:00.000Z',
          inspectionStatus: 'completed',
          findings: 'No issues',
          recommendations: 'None',
        }),
        responses: { 201: created, 403: { description: 'Forbidden' } },
      },
    },
    '/inspections/schedules': {
      get: {
        tags: ['Inspections'],
        summary: 'List inspection schedules',
        security: bearerAuth,
        responses: { 200: ok },
      },
      post: {
        tags: ['Inspections'],
        summary: 'Schedule an inspection and notify the assigned inspector',
        security: bearerAuth,
        requestBody: jsonBody({
          extinguisherId: '<uuid>',
          assignedInspector: '<uuid>',
          scheduledDate: '2026-06-10T10:00:00.000Z',
          scheduledTime: '10:00',
          notes: 'Quarterly check',
        }),
        responses: { 201: created, 403: { description: 'Forbidden' } },
      },
    },
    '/inspections/stats': {
      get: {
        tags: ['Inspections'],
        summary: 'Inspection counts (pending, completed, overdue)',
        security: bearerAuth,
        responses: { 200: ok },
      },
    },

    '/maintenance': {
      get: {
        tags: ['Maintenance'],
        summary: 'List maintenance logs (paginated)',
        security: bearerAuth,
        responses: { 200: ok, 401: unauthorized },
      },
      post: {
        tags: ['Maintenance'],
        summary: 'Log a maintenance activity',
        security: bearerAuth,
        requestBody: jsonBody({
          extinguisherId: '<uuid>',
          actionTaken: 'Refilled and pressure tested',
          maintenanceDate: '2026-06-02T09:00:00.000Z',
          issuesIdentified: 'Low pressure',
          recommendations: 'Re-check in 3 months',
        }),
        responses: { 201: created, 401: unauthorized },
      },
    },

    '/compliance/dashboard': {
      get: {
        tags: ['Compliance'],
        summary: 'Compliance score and risk counts',
        security: bearerAuth,
        responses: { 200: ok },
      },
    },
    '/compliance': {
      get: {
        tags: ['Compliance'],
        summary: 'List compliance records (paginated)',
        security: bearerAuth,
        responses: { 200: ok },
      },
    },

    '/reports': {
      get: {
        tags: ['Reports'],
        summary: 'List generated report history (paginated)',
        security: bearerAuth,
        responses: { 200: ok },
      },
    },
    '/reports/summary': {
      get: {
        tags: ['Reports'],
        summary: 'Real-time summaries for inventory, inspection, compliance and maintenance',
        security: bearerAuth,
        responses: { 200: ok },
      },
    },
    '/reports/generate': {
      post: {
        tags: ['Reports'],
        summary: 'Generate and export a report (CSV or PDF)',
        security: bearerAuth,
        requestBody: jsonBody({
          reportType: 'inventory',
          reportFormat: 'pdf',
          reportName: 'monthly-inventory',
        }),
        responses: { 201: created, 403: { description: 'Forbidden' } },
      },
    },

    '/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List in-app notifications for the authenticated user',
        security: bearerAuth,
        responses: { 200: ok, 401: unauthorized },
      },
    },
  },
}

/** Backwards-compatible alias. */
export const openApiStub = openApiSpec
