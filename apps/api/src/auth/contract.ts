import type { FastifyRequest } from 'fastify';

/** Provider boundary for any future replacement of the selected local-account implementation. */
export interface Principal {
  internalUserId: string;
  role: 'A' | 'SM' | 'SR';
}

export interface AuthenticationAdapter {
  authenticate(request: FastifyRequest): Promise<Principal | null>;
}

// Current local-account implementation and server-side sessions live in sessions.ts.
