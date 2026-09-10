/**
 * A simple Circuit Breaker implementation to prevent cascading failures
 * when external services (Twilio, Razorpay, etc.) are down or slow.
 */

export enum CircuitBreakerState {
  CLOSED, // Normal operation
  OPEN, // Failure detected, rejecting requests
  HALF_OPEN, // Testing if service recovered
}

export interface CircuitBreakerOptions {
  failureThreshold: number; // Number of failures before opening the circuit
  resetTimeoutMs: number; // Time to wait before entering HALF_OPEN
  monitorIntervalMs?: number; // Optional interval to reset failure count
}

export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED;
  private failureCount = 0;
  private lastFailureTime = 0;
  private nextAttemptTime = 0;

  constructor(private readonly options: CircuitBreakerOptions) {}

  async execute<T>(action: () => Promise<T>): Promise<T> {
    if (this.state === CircuitBreakerState.OPEN) {
      if (Date.now() > this.nextAttemptTime) {
        this.state = CircuitBreakerState.HALF_OPEN;
      } else {
        throw new Error(
          'Circuit Breaker is OPEN. Request rejected to prevent cascading failure.',
        );
      }
    }

    try {
      const result = await action();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failureCount = 0;
    this.state = CircuitBreakerState.CLOSED;
  }

  private onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.options.failureThreshold) {
      this.state = CircuitBreakerState.OPEN;
      this.nextAttemptTime = Date.now() + this.options.resetTimeoutMs;
    }
  }

  getState(): CircuitBreakerState {
    return this.state;
  }
}

/**
 * Decorator to apply Circuit Breaker to a class method
 */
export function UseCircuitBreaker(options: CircuitBreakerOptions) {
  const breaker = new CircuitBreaker(options);

  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: any[]) {
      return breaker.execute(() => originalMethod.apply(this, args));
    };

    return descriptor;
  };
}
