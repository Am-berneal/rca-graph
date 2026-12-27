"""
Real live introspection of the machine this backend process is actually
running on, via `psutil` -- genuinely different from everything else in
this app. The scripted demo timeline (data/incident_timeline.json) and the
webhook-ingested alerts (/api/webhook/alerts) both represent a *synthetic
7-service topology* (see data/dependency_graph.json) -- cdn, firewall,
web_server, app_server, db, search_service, file_storage are made-up
service names, not real deployed infrastructure.

This module reports on the *one real host* the backend happens to be
running on right now: actual CPU/memory/disk numbers, and whether real
processes matching "this looks like a web server" / "this looks like an
app server" are actually running. It does not, and cannot, claim that the
synthetic topology is deployed as separate real machines -- there is one
process (this API) and, in local dev, a Vite dev-server process next to it.
Treat "app_server"/"web_server" here as heuristic process-name matches,
not a real service registry lookup.
"""
from __future__ import annotations

import os
from datetime import datetime, timezone
from pathlib import Path

import psutil


def _status_from_thresholds(value: float, warn: float, crit: float) -> str:
    if value >= crit:
        return "critical"
    if value >= warn:
        return "warning"
    return "ok"


def host_status() -> dict:
    """Real: actual OS-level resource usage of the machine running this
    process, read live via psutil -- not a canned number."""
    vm = psutil.virtual_memory()
    disk = psutil.disk_usage("/")
    cpu_percent = psutil.cpu_percent(interval=0.2)
    statuses = [
        _status_from_thresholds(cpu_percent, 70, 90),
        _status_from_thresholds(vm.percent, 75, 90),
        _status_from_thresholds(disk.percent, 85, 95),
    ]
    overall = "critical" if "critical" in statuses else ("warning" if "warning" in statuses else "ok")
    return {
        "label": "Host OS",
        "status": overall,
        "cpu_percent": round(cpu_percent, 1),
        "memory_percent": round(vm.percent, 1),
        "memory_used_mb": round(vm.used / 1024 / 1024, 1),
        "memory_total_mb": round(vm.total / 1024 / 1024, 1),
        "disk_percent": round(disk.percent, 1),
        "disk_free_gb": round(disk.free / 1024 / 1024 / 1024, 2),
        "boot_time": datetime.fromtimestamp(psutil.boot_time(), tz=timezone.utc).isoformat(),
    }


def process_status(label: str, match_terms: list[str]) -> dict:
    """Real: scans actually-running processes and reports the live
    CPU/RSS/uptime of the first one whose command line contains any of
    match_terms. Honest limitation: this is a command-line substring match,
    not a service registry -- if two matching processes are running, this
    reports whichever psutil.process_iter() happens to return first."""
    for proc in psutil.process_iter(["pid", "cmdline", "create_time"]):
        try:
            cmdline = " ".join(proc.info["cmdline"] or [])
            if not any(term in cmdline for term in match_terms):
                continue
            with proc.oneshot():
                cpu = proc.cpu_percent(interval=0.1)
                mem_mb = proc.memory_info().rss / 1024 / 1024
                uptime_s = max(0.0, datetime.now().timestamp() - proc.info["create_time"])
            return {
                "label": label,
                "found": True,
                "status": _status_from_thresholds(cpu, 70, 90),
                "pid": proc.info["pid"],
                "cpu_percent": round(cpu, 1),
                "memory_mb": round(mem_mb, 1),
                "uptime_s": round(uptime_s, 1),
            }
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            continue
    return {"label": label, "found": False, "status": "unknown"}


def db_file_status(db_path: Path) -> dict:
    """Real: actual file size/mtime of the SQLite database file, and real
    free disk space on its volume. Honest limitation: SQLite has no running
    server process to probe for connection-pool/query-latency style health
    -- so this is file-level health, not a database server's health."""
    if not db_path.exists():
        return {"label": "Database (SQLite file)", "found": False, "status": "unknown"}
    st = db_path.stat()
    disk = psutil.disk_usage(str(db_path.parent))
    return {
        "label": "Database (SQLite file)",
        "found": True,
        "status": "warning" if disk.percent > 90 else "ok",
        "size_kb": round(st.st_size / 1024, 1),
        "last_modified": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
        "disk_free_gb": round(disk.free / 1024 / 1024 / 1024, 2),
    }
