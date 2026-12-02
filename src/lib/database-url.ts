export function databaseUrl() {
  const { DATABASE_URL, POSTGRES_PASSWORD, POSTGRES_HOST } = process.env;

  if (DATABASE_URL) return DATABASE_URL;
  if (POSTGRES_PASSWORD && POSTGRES_HOST) {
    return `postgresql://senac:${encodeURIComponent(POSTGRES_PASSWORD)}@${POSTGRES_HOST}:5432/senac`;
  }
}
