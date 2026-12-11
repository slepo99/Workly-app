import { SignJWT, jwtVerify } from "jose";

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
  const { payload } = await jwtVerify(token, getSecret());

  return payload;
}
