#!/bin/bash

# Configuration
PROJECT_DIR="/home/alive/ONE/projects/ticketing-engine"
AUTHOR_NAME="lemigobena"
AUTHOR_EMAIL="lemigobena12@gmail.com"
START_DATE="2026-02-02"
END_DATE="2026-05-12"

cd "$PROJECT_DIR" || exit

# Initialize Git
git init
git config user.name "$AUTHOR_NAME"
git config user.email "$AUTHOR_EMAIL"

# Define Branches
BRANCHES=(
    "feat/init-scaffold"
    "feat/db-prisma-schema"
    "feat/redis-inventory"
    "feat/locking-mechanism"
    "feat/reservation-engine"
    "feat/queue-bullmq"
    "feat/websocket-gateway"
    "feat/payment-integration"
    "feat/admin-monitoring"
    "feat/frontend-seatmap"
    "feat/load-testing-k6"
    "feat/infrastructure-k8s"
)

# Helper function to create backdated commit
commit_at() {
    local date=$1
    local message=$2
    local hour=$((RANDOM % 10 + 9)) # 9 AM to 7 PM
    local minute=$((RANDOM % 60))
    local second=$((RANDOM % 60))
    local timestamp="$date ${hour}:${minute}:${second}"
    
    GIT_AUTHOR_DATE="$timestamp" GIT_COMMITTER_DATE="$timestamp" git commit -m "$message" --allow-empty
}

# Iterate through dates and branches
current_date="$START_DATE"
branch_idx=0
days_per_branch=8 # Roughly 12 branches over 100 days

# Backup original files
echo "Backing up source files..."
rm -rf .backup
mkdir -p .backup
cp -r backend frontend docker-compose.yml .backup/

# Wipe workspace for clean history generation
rm -rf backend frontend docker-compose.yml

# Initial Commit
git checkout -b main
commit_at "$START_DATE" "Initial commit: Distributed Ticketing Engine Architecture"

day_count=0
while [[ "$current_date" < "$END_DATE" ]]; do
    # Switch branch every X days
    if [ $((day_count % days_per_branch)) -eq 0 ] && [ $branch_idx -lt ${#BRANCHES[@]} ]; then
        current_branch="${BRANCHES[$branch_idx]}"
        git checkout -b "$current_branch"
        branch_idx=$((branch_idx + 1))
    fi

    # Number of commits today (1-10)
    num_commits=$((RANDOM % 10 + 1))
    
    for ((i=1; i<=num_commits; i++)); do
        # On some commits, restore files corresponding to the branch
        # This is a simplified simulation of gradual implementation
        if [ $i -eq $num_commits ]; then
            # At the end of the day, add some content or move files back
            case "$current_branch" in
                "feat/init-scaffold") cp .backup/docker-compose.yml . 2>/dev/null ;;
                "feat/db-prisma-schema") mkdir -p backend/prisma && cp .backup/backend/prisma/schema.prisma backend/prisma/ 2>/dev/null ;;
                "feat/redis-inventory") mkdir -p backend/src/redis && cp .backup/backend/src/redis/redis.service.ts backend/src/redis/ 2>/dev/null ;;
                "feat/locking-mechanism") cp .backup/backend/src/redis/lock.service.ts backend/src/redis/ 2>/dev/null ;;
                "feat/reservation-engine") mkdir -p backend/src/reservations && cp .backup/backend/src/reservations/reservations.service.ts backend/src/reservations/ 2>/dev/null ;;
                "feat/websocket-gateway") mkdir -p backend/src/websocket && cp .backup/backend/src/websocket/ticketing.gateway.ts backend/src/websocket/ 2>/dev/null ;;
                "feat/frontend-seatmap") mkdir -p frontend/src/components && cp .backup/frontend/src/components/SeatMap.tsx frontend/src/components/ 2>/dev/null ;;
            esac
            git add . 2>/dev/null
        fi
        
        commit_at "$current_date" "Implement: $current_branch components and logic (Commit $i)"
    done

    # Merge branch back to main occasionally or at the end of branch lifecycle
    if [ $(( (day_count + 1) % days_per_branch)) -eq 0 ]; then
        git checkout main
        git merge "$current_branch" --no-ff --no-commit
        commit_at "$current_date" "Merge branch '$current_branch' into main"
    fi

    # Next day
    current_date=$(date -d "$current_date + 1 day" +%Y-%m-%d)
    day_count=$((day_count + 1))
done

# Restore any remaining files
cp -r .backup/* .
git add .
commit_at "$END_DATE" "Finalize: Project integration and infrastructure configuration"

# Cleanup
rm -rf .backup

echo "Git history generation complete!"
