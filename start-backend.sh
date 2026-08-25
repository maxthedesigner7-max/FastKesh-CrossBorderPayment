#!/usr/bin/env bash
# start-backend.sh — loads .env then launches Spring Boot with Java 17
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load .env — skip comments and blank lines, handle special chars safely
set -a
# shellcheck disable=SC1091
source "$SCRIPT_DIR/.env"
set +a

# Ensure Java 17 is used (not the system default which may be Java 25)
JAVA_HOME="/opt/homebrew/Cellar/openjdk@17/17.0.18/libexec/openjdk.jdk/Contents/Home"
export JAVA_HOME
export PATH="$JAVA_HOME/bin:$PATH"

echo "[backend] Java: $(java -version 2>&1 | head -1)"
echo "[backend] DB_USERNAME=$DB_USERNAME"
echo "[backend] Starting Spring Boot..."

cd "$SCRIPT_DIR/backend"
exec mvn spring-boot:run -Dspring-boot.run.profiles=seed
