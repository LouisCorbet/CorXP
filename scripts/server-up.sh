#!/bin/sh
set -eu
# Resolve the path of this checkout independently from the current directory.
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SERVER_DIR="$SCRIPT_DIR/../server"
MODE="${1:-standalone}"
case "$MODE" in
  standalone) COMPOSE="$SERVER_DIR/compose.yaml" ;;
  existing-caddy) COMPOSE="$SERVER_DIR/compose.existing-caddy.yaml" ;;
  *) echo "Usage: $0 [standalone|existing-caddy]" >&2; exit 2 ;;
esac
docker compose -f "$COMPOSE" up -d
