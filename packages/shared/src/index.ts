/** Infrastructure-only contracts. Domain DTOs await the approved feature decisions. */
export interface HealthResponse {
  status: 'ok';
}

export interface ReadinessResponse {
  status: 'ok' | 'unavailable';
  checks: { database: 'up' | 'down' | 'not_configured' };
}

export * from './domain.js';
