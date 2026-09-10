import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';

/**
 * GatewayIoAdapter — production-grade WebSocket adapter for NestJS + Fastify.
 *
 * Root cause of "xhr poll error" / "Transport unknown":
 *
 *  When @WebSocketGateway({ namespace: '/interview' }) is used WITHOUT an explicit
 *  port, NestJS passes the app listen-port (4000) to adapter.create(). The base
 *  IoAdapter.createIOServer() branch:
 *
 *      if (this.httpServer && port === 0) → new Server(this.httpServer, opts)  ← CORRECT
 *      else                               → new Server(port, opts)              ← WRONG
 *
 *  Because port === 4000 (not 0), it always hits the WRONG branch: it creates a
 *  standalone Socket.IO HTTP server on port 4000. This detached server fights with
 *  Fastify for the same port. Fastify wins the LISTEN race, so the Socket.IO server
 *  silently fails to bind. Requests to /socket.io/ are handled by Fastify which
 *  returns 400 {"code":0,"message":"Transport unknown"}.
 *
 * Fix:
 *  Override create() to call createIOServer with port=0, forcing the adapter to
 *  attach Socket.IO to the already-running Fastify http.Server instead of spawning
 *  a competing server. Also explicitly enable both transports and allowEIO3.
 */
export class GatewayIoAdapter extends IoAdapter {
  /**
   * Override create() so that Socket.IO always attaches to the existing
   * Fastify http.Server (via port=0) rather than spawning a new server.
   */
  create(port: number, options?: ServerOptions): any {
    // Force port=0 so that createIOServer uses `this.httpServer` (Fastify's
    // underlying Node.js http.Server) instead of creating a standalone server.
    return super.create(0, options);
  }

  createIOServer(port: number, options?: ServerOptions): any {
    console.log(
      '[GatewayIoAdapter] createIOServer — attaching to Fastify httpServer, transports: polling+websocket',
    );
    return super.createIOServer(port, {
      allowEIO3: true,
      ...options,
      transports: ['polling', 'websocket'], // Force both transports to avoid override by websocket-only gateways sharing the port
    });
  }
}
