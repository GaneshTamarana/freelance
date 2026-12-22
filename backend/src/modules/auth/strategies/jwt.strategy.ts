import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../../database/schemas/user.schema.js';
import { ResilientSessionService } from '../../../infrastructure/redis/resilient-session.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private sessionService: ResilientSessionService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET environment variable is required');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: any) {
    // SECURITY: Cross-reference JWT with Redis session store for revocation support.
    // We only hard-reject if Redis IS reachable and the session is explicitly absent
    // (meaning the user was force-logged out / session was revoked).
    // When Redis is offline, we fall through and trust the JWT cryptographic signature
    // so that a backend restart does not log everyone out.
    // Sanitize sub to ensure it's always a clean string ID, even if deserialized as Buffer or Object
    const subStr = payload?.sub
      ? (typeof payload.sub === 'object' && payload.sub.buffer && Buffer.isBuffer(payload.sub.buffer)
          ? payload.sub.buffer.toString('hex')
          : (Buffer.isBuffer(payload.sub) ? payload.sub.toString('hex') : (payload.sub._id || payload.sub.id || payload.sub).toString()))
      : '';

    if (subStr) {
      try {
        const session = await this.sessionService.getSession(subStr);

        if (session === null && this.sessionService.isRedisReady()) {
          // Redis is up but session is missing → explicit revocation
          throw new UnauthorizedException('Session expired or revoked');
        }

        // Sliding expiration: refresh TTL asynchronously if session exists
        if (session) {
          this.sessionService.saveSession(subStr, session).catch(() => {});
        }
      } catch (e) {
        if (e instanceof UnauthorizedException) throw e;
        // Any other Redis error → fall through and trust the JWT
      }
    }

    // Dynamic role retrieval to bypass stale JWT tokens on the client
    let dbRoles: string[] = [];
    try {
      const dbUser = await this.userModel.findById(subStr).select('roles');
      if (dbUser) {
        dbRoles = dbUser.roles || [];
      } else {
        throw new UnauthorizedException('User account no longer exists');
      }
    } catch (e) {
      if (e instanceof UnauthorizedException) throw e;
    }

    const roles = dbRoles.length > 0 ? dbRoles : (payload.roles || (payload.role ? [payload.role] : []));

    return {
      userId: subStr,
      email: payload.email,
      role: payload.role,
      roles: roles,
      firstName: payload.firstName,
      lastName: payload.lastName,
      isSetupToken: payload.isSetupToken || false,
      avatar: payload.avatar,
    };
  }
}
