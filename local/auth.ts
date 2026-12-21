import { SignJWT, jwtVerify } from 'jose';

const issuer = 'http://127.0.0.1:3000';
const audience = 'donations-task';
const scope = 'donations:write';

export function issueToken(key: Uint8Array) {
  return new SignJWT({ scope })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(key);
}

export async function authorize(header: string | undefined, key: Uint8Array) {
  const token = /^Bearer (\S+)$/i.exec(header ?? '')?.[1];
  if (!token) return 401;

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'], issuer, audience, requiredClaims: ['exp']
    });
    const scopes = typeof payload.scope === 'string' ? payload.scope.split(' ') : [];
    return scopes.includes(scope) ? 200 : 403;
  } catch {
    return 401;
  }
}
