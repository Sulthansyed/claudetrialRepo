"""Which episode a tool works on. Set OCLC_CFG to a config file (default: config/upkk-2027.json, episode 1).
Outputs go to cfg["paths"]["out"] (default "out"); deliverables are named "oclc-<cfg id>.*"."""
import json, os, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CFG_REL = os.environ.get("OCLC_CFG", "config/upkk-2027.json")
CFG_PATH = ROOT / CFG_REL
cfg = json.loads(CFG_PATH.read_text(encoding="utf-8"))
OUT = ROOT / cfg.get("paths", {}).get("out", "out")
NAME = "oclc-" + cfg["id"]
