import { SignJWT, jwtVerify } from "jose";
import { createError } from "h3";

function getSecret() {
  const value = process.env.JWT_SECRET;

  if (!value) {
    throw new Error("JWT_SECRET is not configured");
  }

  return new TextEncoder().encode(value);
}

export async function createJwt(payload: { userId: string; role: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyJwt(token: string) {
  const secret = getSecret();

  try {
    const { payload } = await jwtVerify(token, secret);

    return payload;
  } catch {
    throw createError({
      statusCode: 401,
      statusMessage: "Invalid or expired token",
    });
  }
}
