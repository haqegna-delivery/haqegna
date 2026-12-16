// Read-only startup checks for private add-ons. Never log URLs, query errors or Redis replies.
const { spawnSync } = require("node:child_process");
const { createConnection } = require("node:net");
const report = (name, result) => console.log("HAQ_CHECK", name, result);
try {
  const url = new URL(process.env.DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw Error();
  const sql = `SELECT 'extensions=' || coalesce(string_agg(name || ':' || CASE WHEN installed_version IS NULL THEN 'available' ELSE 'installed' END, ','), 'none') FROM pg_available_extensions WHERE name IN ('postgis','pg_trgm','citext');
SELECT 'roles=' || count(*) FROM pg_roles WHERE rolname IN ('haqegna_app','haqegna_migrator');
SELECT 'migrations=' || (to_regclass('public.alembic_version') IS NOT NULL)::text;
SELECT 'can_create_role=' || (rolcreaterole OR rolsuper)::text FROM pg_roles WHERE rolname=current_user;`;
  const res = spawnSync("psql", ["-XAtw", "-v", "ON_ERROR_STOP=1", "-c", sql], {
    env: {
      PATH: process.env.PATH,
      PGHOST: url.hostname,
      PGPORT: url.port || "5432",
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
      PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
      PGCONNECT_TIMEOUT: "5",
      PGOPTIONS:
        "-c default_transaction_read_only=on -c statement_timeout=4000",
    },
    timeout: 9000,
    encoding: "utf8",
  });
  report(
    "postgres",
    res.status === 0 ? res.stdout.trim().replaceAll("\n", " ") : "failed",
  );
} catch {
  report("postgres", "unavailable");
}
try {
  const u = new URL(process.env.REDIS_URL);
  if (u.protocol !== "redis:") throw Error();
  const client = createConnection({
    host: u.hostname,
    port: Number(u.port || 6379),
  });
  const cmd = (...args) =>
    "*" +
    args.length +
    "\r\n" +
    args.map((x) => "$" + Buffer.byteLength(x) + "\r\n" + x + "\r\n").join("");
  let reply = "";
  client.setTimeout(5000, () => client.destroy());
  client.on("connect", () =>
    client.write(
      (u.password
        ? cmd(
            "AUTH",
            ...(u.username ? [decodeURIComponent(u.username)] : []),
            decodeURIComponent(u.password),
          )
        : "") + cmd("PING"),
    ),
  );
  client.on("data", (data) => {
    reply += data;
    if (reply.includes("+PONG\r\n") || reply.startsWith("-")) client.destroy();
  });
  client.on("error", () => client.destroy());
  client.on("close", () =>
    report("redis", reply.endsWith("+PONG\r\n") ? "ready" : "failed"),
  );
} catch {
  report("redis", "unavailable");
}
