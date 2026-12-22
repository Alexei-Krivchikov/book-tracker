const secret = process.env.JWT_SECRET;
if (!secret?.trim()) {
  throw new Error("JWT_SECRET is required");
}

export const jwtConstants = {
  secret,
};
