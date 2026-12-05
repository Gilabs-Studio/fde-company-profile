#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="$ROOT_DIR/tools/k6/.env"

# Ensure Linuxbrew k6 is on PATH when available
if ! command -v k6 >/dev/null 2>&1 && [[ -x "/home/linuxbrew/.linuxbrew/bin/k6" ]]; then
  export PATH="/home/linuxbrew/.linuxbrew/bin:$PATH"
fi

# Load tools/k6/.env without clobbering explicitly passed CLI env vars
if [[ -f "$ENV_FILE" ]]; then
  while IFS= read -r line || [[ -n "$line" ]]; do
    # Strip CR and skip comments/blank lines
    line="${line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" != *=* ]] && continue
    key="${line%%=*}"
    val="${line#*=}"
    # Trim whitespace around key
    key="$(printf '%s' "$key" | xargs)"
    [[ -z "$key" ]] && continue
    # Strip matching surrounding quotes, otherwise trim leading/trailing whitespace
    if [[ "$val" =~ ^\"(.*)\"$ ]]; then
      val="${BASH_REMATCH[1]}"
    elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
      val="${BASH_REMATCH[1]}"
    else
      val="$(printf '%s' "$val" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
    fi
    # Only export if not already set in current shell environment and value is non-empty
    if [[ -z "${!key+x}" && -n "$val" ]]; then
      export "$key=$val"
    fi
  done < "$ENV_FILE"
fi

if [[ "${1:-}" == "--preset" ]]; then
  PRESET="${2:-}"
  shift 2 || true
  TS="$(date +%Y%m%d-%H%M%S)"

  case "$PRESET" in
    base)
      echo "==> [Preset: base] Baseline ringan (20 VU selama 1m, cek latensi normal & 0 error)"
      export VUS="${VUS:-20}"
      export DURATION="${DURATION:-1m}"
      export SUMMARY_OUT="${SUMMARY_OUT:-tools/k6/results/preset-base-${TS}.json}"
      exec k6 run "$@" "$ROOT_DIR/tools/k6/tests/load.js"
      ;;
    normal)
      echo "==> [Preset: normal] Trafik harian normal (API 100 VU + Web 50 VU + SSE 30 VU + Security)"
      export PEAK_VUS="${PEAK_VUS:-100}"
      export WEB_VUS="${WEB_VUS:-50}"
      export SSE_VUS="${SSE_VUS:-30}"
      export SUMMARY_OUT="${SUMMARY_OUT:-tools/k6/results/preset-normal-${TS}.json}"
      exec k6 run "$@" "$ROOT_DIR/tools/k6/tests/full-production.js"
      ;;
    peak)
      echo "==> [Preset: peak] Jam sibuk / campaign (API 500 VU + Web 250 VU + SSE 100 VU + Security)"
      export PEAK_VUS="${PEAK_VUS:-500}"
      export WEB_VUS="${WEB_VUS:-250}"
      export SSE_VUS="${SSE_VUS:-100}"
      export SUMMARY_OUT="${SUMMARY_OUT:-tools/k6/results/preset-peak-${TS}.json}"
      exec k6 run "$@" "$ROOT_DIR/tools/k6/tests/full-production.js"
      ;;
    stress)
      echo "==> [Preset: stress] Stress test bertahap ribuan user (200 -> 500 -> 1000 -> 2000 VU)"
      unset VUS DURATION
      export PEAK_VUS="${PEAK_VUS:-2000}"
      export SUMMARY_OUT="${SUMMARY_OUT:-tools/k6/results/preset-stress-${TS}.json}"
      exec k6 run "$@" "$ROOT_DIR/tools/k6/tests/stress.js"
      ;;
    spike)
      echo "==> [Preset: spike] Lonjakan mendadak (50 -> 1500 -> 50 VU, uji crash & recovery)"
      unset VUS DURATION
      export SPIKE_VUS="${SPIKE_VUS:-1500}"
      export SUMMARY_OUT="${SUMMARY_OUT:-tools/k6/results/preset-spike-${TS}.json}"
      exec k6 run "$@" "$ROOT_DIR/tools/k6/tests/spike.js"
      ;;
    breaking)
      echo "==> [Preset: breaking] Uji batas maksimal ekstrem (300 -> 750 -> 1500 -> 3000 VU)"
      unset VUS DURATION
      export PEAK_VUS="${PEAK_VUS:-3000}"
      export SUMMARY_OUT="${SUMMARY_OUT:-tools/k6/results/preset-breaking-${TS}.json}"
      exec k6 run "$@" "$ROOT_DIR/tools/k6/tests/stress.js"
      ;;
    *)
      echo "Pemakaian: pnpm k6:preset <base|normal|peak|stress|spike|breaking>"
      exit 1
      ;;
  esac
fi

SCRIPT="${1:?Path skrip k6 wajib diisi}"
shift
exec k6 run "$@" "$SCRIPT"
