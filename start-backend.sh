#!/usr/bin/env bash
# start-backend.sh — loads .env then launches Spring Boot on Java 21.
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load .env if present (DB creds, JWT_SECRET, SMS_GATEWAY_SECRET).
if [ -f "$SCRIPT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$SCRIPT_DIR/.env"
  set +a
else
  echo "[backend] WARNING: $SCRIPT_DIR/.env not found — the app needs DB_USERNAME," \
       "DB_PASSWORD, JWT_SECRET and SMS_GATEWAY_SECRET in the environment or it will not start." >&2
fi

# Pin Java 21 (the version the Docker image and pom.xml target). Falls back to
# whatever `java` is on PATH if no JDK 21 is registered with java_home.
if /usr/libexec/java_home -v 21 >/dev/null 2>&1; then
  JAVA_HOME="$(/usr/libexec/java_home -v 21)"
  export JAVA_HOME
  export PATH="$JAVA_HOME/bin:$PATH"
fi

echo "[backend] Java: $(java -version 2>&1 | head -1)"
echo "[backend] DB_USERNAME=${DB_USERNAME:-<unset>}"
echo "[backend] Starting Spring Boot (profile: seed)..."

cd "$SCRIPT_DIR/backend"
exec mvn spring-boot:run -Dspring-boot.run.profiles=seed
