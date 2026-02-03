#!/bin/bash
# Post-commit review hook for Claude Code
# Triggers after Bash tool calls that contain git commit commands.
# Runs build, tests, and produces a diff summary for review.

set -euo pipefail

INPUT=$(cat)
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty')

# Only trigger on git commit commands (not amend, not rebase, not other git ops)
if [[ ! "$COMMAND" =~ git[[:space:]]+commit ]]; then
  exit 0
fi

PROJECT_DIR="${CLAUDE_PROJECT_DIR:-.}"
RESULTS_DIR="$PROJECT_DIR/.claude/hooks/results"
mkdir -p "$RESULTS_DIR"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
RESULT_FILE="$RESULTS_DIR/review_$TIMESTAMP.log"

# Capture the commit that was just made
COMMIT_SHA=$(git -C "$PROJECT_DIR" rev-parse HEAD 2>/dev/null || echo "unknown")
COMMIT_MSG=$(git -C "$PROJECT_DIR" log -1 --pretty=format:"%s" 2>/dev/null || echo "unknown")
COMMIT_DIFF=$(git -C "$PROJECT_DIR" diff HEAD~1 --stat 2>/dev/null || echo "no diff available")
COMMIT_FULL_DIFF=$(git -C "$PROJECT_DIR" diff HEAD~1 2>/dev/null | head -500 || echo "no diff available")

{
  echo "=== POST-COMMIT REVIEW ==="
  echo "Commit: $COMMIT_SHA"
  echo "Message: $COMMIT_MSG"
  echo "Time: $(date)"
  echo ""

  # Step 1: Build
  echo "--- BUILD ---"
  if cd "$PROJECT_DIR" && pnpm turbo build 2>&1 | tail -5; then
    echo "BUILD: PASS"
  else
    echo "BUILD: FAIL"
  fi
  echo ""

  # Step 2: Tests (if any exist)
  echo "--- TESTS ---"
  if cd "$PROJECT_DIR" && pnpm turbo test 2>&1 | tail -10; then
    echo "TESTS: PASS"
  else
    echo "TESTS: FAIL (or no tests configured)"
  fi
  echo ""

  # Step 3: Diff summary
  echo "--- FILES CHANGED ---"
  echo "$COMMIT_DIFF"
  echo ""

  echo "--- DIFF (first 500 lines) ---"
  echo "$COMMIT_FULL_DIFF"
  echo ""

  echo "=== END REVIEW ==="
} > "$RESULT_FILE" 2>&1

# Read the results
BUILD_STATUS="UNKNOWN"
TEST_STATUS="UNKNOWN"
if grep -q "BUILD: PASS" "$RESULT_FILE"; then
  BUILD_STATUS="PASS"
elif grep -q "BUILD: FAIL" "$RESULT_FILE"; then
  BUILD_STATUS="FAIL"
fi
if grep -q "TESTS: PASS" "$RESULT_FILE"; then
  TEST_STATUS="PASS"
elif grep -q "TESTS: FAIL" "$RESULT_FILE"; then
  TEST_STATUS="FAIL"
fi

# Count files changed
FILES_CHANGED=$(echo "$COMMIT_DIFF" | grep -c '|' 2>/dev/null || echo "0")

# Build the summary message
SUMMARY="Post-commit review for '$COMMIT_MSG' ($COMMIT_SHA):
Build: $BUILD_STATUS | Tests: $TEST_STATUS | Files changed: $FILES_CHANGED
Full results: $RESULT_FILE"

# If either failed, include the relevant output
if [[ "$BUILD_STATUS" == "FAIL" ]] || [[ "$TEST_STATUS" == "FAIL" ]]; then
  FAILURE_DETAIL=$(tail -30 "$RESULT_FILE")
  SUMMARY="$SUMMARY

FAILURES DETECTED — review and fix-forward:
$FAILURE_DETAIL"
fi

# Return structured output for Claude Code
jq -n --arg summary "$SUMMARY" --arg file "$RESULT_FILE" '{
  "systemMessage": $summary,
  "hookSpecificOutput": {
    "additionalContext": ("Review complete. Results saved to " + $file + ". If failures detected, fix-forward with a new commit. If significant architectural issues found in the diff, create a GitHub issue with needs-review label.")
  }
}'

exit 0
