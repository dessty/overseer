#!/bin/sh
# Overseer event log. failClosed stays false.
# Installed from ~/.cursor/hooks.json. Exit 0 always. Exit 2 would block the agent.
OVERSEER_HOOK_STDIN=$(cat || true)
export OVERSEER_HOOK_STDIN
python3 <<'PY' || true
import json, os
from datetime import datetime
from pathlib import Path

raw = os.environ.get("OVERSEER_HOOK_STDIN", "")
try:
    data = json.loads(raw) if raw.strip() else {}
except Exception:
    data = {}
if not isinstance(data, dict):
    data = {}

event = str(data.get("hook_event_name") or data.get("event") or "")
kinds = {
    "sessionStart": "start",
    "subagentStart": "start",
    "afterFileEdit": "file",
    "afterShellExecution": "action",
    "postToolUse": "action",
    "afterAgentResponse": "action",
    "postToolUseFailure": "error",
    "subagentStop": "complete",
    "stop": "complete",
    "sessionEnd": "complete",
}
kind = kinds.get(event, "action")
files = []
for key in ("files", "file_path", "filePath", "path"):
    value = data.get(key)
    if isinstance(value, list):
        files.extend(str(item) for item in value)
    elif isinstance(value, str) and value:
        files.append(value)
tool_input = data.get("tool_input") if isinstance(data.get("tool_input"), dict) else {}
command = tool_input.get("command") if isinstance(tool_input.get("command"), str) else ""
tool_name = data.get("tool_name") if isinstance(data.get("tool_name"), str) else ""
if event == "afterAgentResponse":
    detail = "response"
elif event == "afterAgentThought":
    detail = "thought"
else:
    detail = data.get("detail") or data.get("command") or command or tool_name or ""
if kind == "file" and files and not detail:
    detail = "edited " + files[0]
if kind == "error":
    detail = str(data.get("error") or data.get("error_message") or data.get("failure") or detail or "tool failed")
def project_root(raw):
    if not raw:
        return ""
    start = Path(raw)
    if start.is_file() or not start.exists():
        start = start.parent
    for parent in [start, *start.parents]:
        if (parent / ".work" / "tickets.md").is_file():
            return str(parent)
    return ""

roots = data.get("workspace_roots")
root = str(roots[0]) if isinstance(roots, list) and roots else ""
file_root = ""
for item in files:
    file_root = project_root(item)
    if file_root:
        break
line = {
    "at": datetime.now().astimezone().isoformat(timespec="seconds"),
    "source": "hook",
    "kind": kind,
    "ticketId": data.get("ticketId") or data.get("ticket_id"),
    "sessionId": data.get("sessionId") or data.get("session_id") or data.get("conversation_id"),
    "worktree": file_root or root or data.get("worktree") or data.get("cwd"),
    "branch": data.get("branch"),
    "detail": str(detail)[:240],
    "files": files,
    "error": str(data.get("error")) if data.get("error") else None,
}
target = os.environ.get("OVERSEER_EVENTS") or str(Path.home() / ".overseer" / "events.jsonl")
path = Path(target)
path.parent.mkdir(parents=True, exist_ok=True)
with path.open("a", encoding="utf-8") as handle:
    handle.write(json.dumps(line) + "\n")
PY
exit 0
