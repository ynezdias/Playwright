export interface Credentials {
  username: string;
  password: string;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env (or set a CI secret) and fill it in.`,
    );
  }
  return value;
}

/** Reads credentials lazily so tests that don't log in don't need them. */
export function getCredentials(): Credentials {
  return { username: requireEnv('APP_USERNAME'), password: requireEnv('APP_PASSWORD') };
}
