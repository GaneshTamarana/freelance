import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { CircuitBreaker, CircuitState } from './circuit-breaker.js';

describe('CircuitBreaker', () => {
  let cb: CircuitBreaker;

  beforeEach(() => {
    cb = new CircuitBreaker('TestCircuit', {
      failureThreshold: 3,
      recoveryTimeoutMs: 100,
      halfOpenMaxRequests: 2,
    });
  });

  it('should start in CLOSED state', () => {
    expect(cb.getState()).toBe(CircuitState.CLOSED);
    expect(cb.isAvailable()).toBe(true);
  });

  it('should open after failure threshold is reached', () => {
    cb.recordFailure();
    cb.recordFailure();
    expect(cb.getState()).toBe(CircuitState.CLOSED);

    cb.recordFailure();
    expect(cb.getState()).toBe(CircuitState.OPEN);
    expect(cb.isAvailable()).toBe(false);
  });

  it('should transition to HALF_OPEN after recovery timeout', async () => {
    cb.recordFailure();
    cb.recordFailure();
    cb.recordFailure();
    expect(cb.getState()).toBe(CircuitState.OPEN);

    await new Promise((res) => setTimeout(res, 150));

    expect(cb.isAvailable()).toBe(true); // Calling isAvailable triggers state evaluation
    expect(cb.getState()).toBe(CircuitState.HALF_OPEN);
  });

  it('should close after consecutive successes in HALF_OPEN', async () => {
    // Open the circuit
    cb.recordFailure();
    cb.recordFailure();
    cb.recordFailure();

    // Wait for recovery
    await new Promise((res) => setTimeout(res, 150));
    cb.isAvailable(); // Move to HALF_OPEN

    cb.recordSuccess();
    expect(cb.getState()).toBe(CircuitState.HALF_OPEN);

    cb.recordSuccess();
    expect(cb.getState()).toBe(CircuitState.CLOSED);
  });

  it('should re-open if failure occurs in HALF_OPEN', async () => {
    cb.recordFailure();
    cb.recordFailure();
    cb.recordFailure();

    await new Promise((res) => setTimeout(res, 150));
    cb.isAvailable();

    cb.recordFailure();
    expect(cb.getState()).toBe(CircuitState.OPEN);
  });
});
