import { Logger } from '@nestjs/common';

export enum CircuitState {
  CLOSED,
  OPEN,
  HALF_OPEN,
}

export interface CircuitBreakerOptions {
  failureThreshold: number;
  recoveryTimeoutMs: number;
  halfOpenMaxRequests: number;
}

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private successCount: number = 0;
  private lastFailureTime: number = 0;
  private readonly logger: Logger;

  constructor(
    private readonly name: string,
    private readonly options: CircuitBreakerOptions = {
      failureThreshold: 5,
      recoveryTimeoutMs: 10000,
      halfOpenMaxRequests: 2,
    },
  ) {
    this.logger = new Logger(`CircuitBreaker:${name}`);
  }

  public isAvailable(): boolean {
    this.evaluateState();
    return this.state !== CircuitState.OPEN;
  }

  public recordSuccess(): void {
    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.options.halfOpenMaxRequests) {
        this.close();
      }
    } else if (this.state === CircuitState.CLOSED) {
      this.failureCount = 0;
    }
  }

  public recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (
      this.state === CircuitState.CLOSED &&
      this.failureCount >= this.options.failureThreshold
    ) {
      this.open();
    } else if (this.state === CircuitState.HALF_OPEN) {
      this.open();
    }
  }

  private evaluateState(): void {
    if (this.state === CircuitState.OPEN) {
      if (Date.now() - this.lastFailureTime > this.options.recoveryTimeoutMs) {
        this.halfOpen();
      }
    }
  }

  private open(): void {
    if (this.state !== CircuitState.OPEN) {
      this.state = CircuitState.OPEN;
      this.logger.error(
        `Circuit ${this.name} OPENED. Redis-dependent features will use fallbacks.`,
      );
    }
  }

  private halfOpen(): void {
    this.state = CircuitState.HALF_OPEN;
    this.successCount = 0;
    this.logger.warn(
      `Circuit ${this.name} HALF-OPEN. Probing for connectivity...`,
    );
  }

  private close(): void {
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.logger.log(`Circuit ${this.name} CLOSED. Recovery successful.`);
  }

  public getState(): CircuitState {
    return this.state;
  }
}
