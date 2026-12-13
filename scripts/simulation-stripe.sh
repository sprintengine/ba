#!/usr/bin/env bash
# The reliability simulation with real Stripe test-mode payments, in containers (simulation/compose.stripe.yml;
# docs/simulation.md, "With Stripe in containers"). Used by the nightly workflow, and on any machine with Docker for
# long runs (set DOCKER_CONTEXT to run it on another machine's Docker).
#
#   scripts/simulation-stripe.sh          # start, wait for the run to end, collect the report, clean up
#   scripts/simulation-stripe.sh up       # start and return (for runs of days); the run goes on without this shell
#   scripts/simulation-stripe.sh wait     # wait for a started run to end, then collect, clean up and stop
#   scripts/simulation-stripe.sh logs     # follow the runner's output
#   scripts/simulation-stripe.sh down     # stop and delete everything now, without collecting
#
# Needs STRIPE_TEST_SECRET_KEY (a sandbox's sk_test_ key). STRIPE_TEST_PRICE_PRO and STRIPE_TEST_PRICE_BUSINESS (the
# sandbox's monthly plan prices) turn on the plan upgrades. STRIPE_TEST_PRICE_EXTRA_BOOKINGS (the metered price for
# extra bookings) and STRIPE_TEST_BETA_COUPON (the beta discount) are optional. The run is set with SIM_DURATION
# (30m), SIM_RATE (30), SIM_STRIPE_SHARE (0.3) and SIM_SEED. The report and log land in SIM_OUT_DIR (simulation/out-stripe).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE=(docker compose -f "$ROOT/simulation/compose.stripe.yml")
OUT_DIR="${SIM_OUT_DIR:-$ROOT/simulation/out-stripe}"
STRIPE_CLI_IMAGE=stripe/stripe-cli:v1.56.3

need_key() {
  case "${STRIPE_TEST_SECRET_KEY:-}" in
    sk_test_* | rk_test_*) ;;
    *) echo "STRIPE_TEST_SECRET_KEY must be a Stripe test key (sk_test_...)." >&2; exit 2 ;;
  esac
}

# The compose file needs every secret to be set before it reads. Commands that only act on running containers don't
# use them, so they get stand-ins.
stand_ins() {
  export STRIPE_TEST_SECRET_KEY="${STRIPE_TEST_SECRET_KEY:-unused}" SIM_TOKEN_SECRET="${SIM_TOKEN_SECRET:-unused}" \
    SIMULATION_AUTH_SECRET="${SIMULATION_AUTH_SECRET:-unused}" SIM_WEBHOOK_SECRET="${SIM_WEBHOOK_SECRET:-unused}"
}

up() {
  need_key
  # Fresh secrets for every run. The webhook signing secret is the one that the Stripe CLI signs with for this key.
  SIM_TOKEN_SECRET="$(openssl rand -base64 48)"
  SIMULATION_AUTH_SECRET="$(openssl rand -base64 48)"
  SIM_WEBHOOK_SECRET="$(docker run --rm -e STRIPE_API_KEY="$STRIPE_TEST_SECRET_KEY" "$STRIPE_CLI_IMAGE" listen --print-secret)"
  export SIM_TOKEN_SECRET SIMULATION_AUTH_SECRET SIM_WEBHOOK_SECRET
  "${COMPOSE[@]}" down --volumes --remove-orphans >/dev/null 2>&1 || true
  "${COMPOSE[@]}" up --build --detach
  echo "Started. Follow it with: scripts/simulation-stripe.sh logs"
}

# Deletes the Stripe test accounts of this run's businesses (the accounts in its own database, and no others, so a run
# never touches another run's accounts in the same sandbox). The database is deleted with the containers afterwards.
delete_accounts() {
  local accounts
  accounts="$("${COMPOSE[@]}" exec -T postgres psql -U sim -d sim -Atc \
    "select stripe_account_id from businesses where stripe_account_id is not null and slug like 'sim-%'" 2>/dev/null || true)"
  for account in $accounts; do
    curl -fsS -o /dev/null -X DELETE -u "$STRIPE_TEST_SECRET_KEY:" "https://api.stripe.com/v1/accounts/$account" \
      || echo "Could not delete Stripe test account $account" >&2
  done
  echo "Deleted $(wc -w <<<"$accounts" | tr -d ' ') Stripe test accounts."
}

finish() {
  local code
  "${COMPOSE[@]}" wait sim >/dev/null 2>&1 || true
  code="$(docker inspect --format '{{.State.ExitCode}}' "$("${COMPOSE[@]}" ps --all --quiet sim)" 2>/dev/null || echo 1)"
  mkdir -p "$OUT_DIR"
  "${COMPOSE[@]}" cp sim:/out/. "$OUT_DIR/" || true
  "${COMPOSE[@]}" logs --no-color backend >"$OUT_DIR/backend.log" 2>&1 || true
  "${COMPOSE[@]}" logs --no-color stripe >"$OUT_DIR/stripe.log" 2>&1 || true
  delete_accounts
  "${COMPOSE[@]}" down --volumes --remove-orphans
  echo "Report: $OUT_DIR/report.md"
  exit "${code:-1}"
}

case "${1:-run}" in
  run) up; finish ;;
  up) up ;;
  wait) need_key; stand_ins; finish ;;
  logs) stand_ins; exec "${COMPOSE[@]}" logs --follow sim ;;
  down) stand_ins; "${COMPOSE[@]}" down --volumes --remove-orphans ;;
  *) echo "Usage: scripts/simulation-stripe.sh [run|up|wait|logs|down]" >&2; exit 2 ;;
esac
