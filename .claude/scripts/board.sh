#!/usr/bin/env bash
# GitHub 프로젝트 보드 조작. 세션 시작·종료 스킬이 쓴다.
#   board.sh list [상태]          보드 항목 목록 (상태로 거를 수 있음)
#   board.sh add <이슈번호>        이슈를 보드에 넣고 Backlog 로 둔다
#   board.sh move <이슈번호> <상태> 상태: Backlog | Ready | "In progress" | "In review" | Done
# 필요: gh 토큰에 project 스코프 (gh auth refresh -s project)
set -euo pipefail

OWNER=kwaksss
REPO=kwaksss/yar-mirror
TITLE=yar-mirror # 보드 이름

num=$(gh project list --owner "$OWNER" --format json --jq ".projects[] | select(.title==\"$TITLE\") | .number")
[ -n "$num" ] || { echo "보드 '$TITLE' 를 찾지 못했다. docs/WORKFLOW.md 준비 절차를 확인한다." >&2; exit 1; }

item_id() {
  gh project item-list "$num" --owner "$OWNER" -L 1000 --format json \
    --jq ".items[] | select(.content.number==$1) | .id"
}

move() {
  local item=$1 status=$2 pid fid oid
  pid=$(gh project view "$num" --owner "$OWNER" --format json --jq .id)
  fid=$(gh project field-list "$num" --owner "$OWNER" --format json --jq '.fields[] | select(.name=="Status") | .id')
  oid=$(gh project field-list "$num" --owner "$OWNER" --format json \
    --jq ".fields[] | select(.name==\"Status\") | .options[] | select(.name==\"$status\") | .id")
  [ -n "$oid" ] || { echo "상태 '$status' 가 보드에 없다." >&2; exit 1; }
  gh project item-edit --id "$item" --project-id "$pid" --field-id "$fid" --single-select-option-id "$oid" >/dev/null
  echo "#$3 → $status"
}

case "${1:-}" in
  list)
    gh project item-list "$num" --owner "$OWNER" -L 1000 --format json \
      --jq ".items[] | select(\"${2:-}\"==\"\" or .status==\"${2:-}\") | \"\(.status // \"-\")\t#\(.content.number)\t\(.title)\""
    ;;
  add)
    item=$(gh project item-add "$num" --owner "$OWNER" --url "https://github.com/$REPO/issues/$2" --format json --jq .id)
    move "$item" Backlog "$2"
    ;;
  move)
    item=$(item_id "$2")
    [ -n "$item" ] || item=$(gh project item-add "$num" --owner "$OWNER" --url "https://github.com/$REPO/issues/$2" --format json --jq .id)
    move "$item" "$3" "$2"
    ;;
  *)
    sed -n '2,6p' "$0"; exit 1
    ;;
esac
