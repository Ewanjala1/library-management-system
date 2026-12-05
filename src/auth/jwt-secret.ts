const configuredSecret = process.env.JWT_SECRET;

if (!configuredSecret) {
  throw new Error('JWT_SECRET environment variable is required');
}

export const jwtSecret = configuredSecret;
