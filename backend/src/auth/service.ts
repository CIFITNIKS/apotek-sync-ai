import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { ApiError } from "../errors/api-error.js";
import type { AuthRepository, AuthUser } from "./types.js";

const defaultAccessTokenLifetimeSeconds = 28800;
const tokenIssuer = "apotek-sync-ai";
const tokenAudience = "apotek-sync-ai-api";
const dummyPasswordHash = "$2b$12$/yXESnhuYHvfTTUODgoY2eEiQzaIUsjbVeY41Mp7wTpR0kcrZH8Nu";

export class AuthService {
  private readonly signingKey: Uint8Array;
  private readonly accessTokenLifetimeSeconds: number;

  constructor(
    private readonly repository: AuthRepository,
    jwtSecret: string,
    accessTokenLifetimeSeconds = defaultAccessTokenLifetimeSeconds,
  ) {
    this.signingKey = new TextEncoder().encode(jwtSecret);
    this.accessTokenLifetimeSeconds = accessTokenLifetimeSeconds;
  }

  async login(
    username: string,
    password: string,
  ): Promise<{ accessToken: string; expiresIn: number; user: AuthUser }> {
    const account = await this.repository.findByUsername(username);
    const passwordMatches = await bcrypt.compare(
      password,
      account?.passwordHash ?? dummyPasswordHash,
    );

    if (!account || !account.isActive || !passwordMatches) {
      await this.repository.recordFailedLogin(username);
      throw new ApiError(401, "UNAUTHENTICATED", "Username atau password tidak valid");
    }

    await this.repository.recordLoginSuccess(account.id, account.username);

    const accessToken = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer(tokenIssuer)
      .setAudience(tokenAudience)
      .setSubject(account.id)
      .setIssuedAt()
      .setExpirationTime(`${this.accessTokenLifetimeSeconds}s`)
      .sign(this.signingKey);

    return {
      accessToken,
      expiresIn: this.accessTokenLifetimeSeconds,
      user: {
        id: account.id,
        name: account.name,
        role: account.role,
      },
    };
  }

  async authenticate(accessToken: string): Promise<AuthUser> {
    let subject: string;

    try {
      const { payload } = await jwtVerify(accessToken, this.signingKey, {
        algorithms: ["HS256"],
        audience: tokenAudience,
        issuer: tokenIssuer,
      });
      if (!payload.sub) {
        throw new Error("Token subject is missing");
      }
      subject = payload.sub;
    } catch {
      throw new ApiError(401, "UNAUTHENTICATED", "Token tidak valid atau sudah kedaluwarsa");
    }

    const user = await this.repository.findById(subject);
    if (!user) {
      throw new ApiError(401, "UNAUTHENTICATED", "Token tidak valid atau sudah kedaluwarsa");
    }
    return user;
  }
}
