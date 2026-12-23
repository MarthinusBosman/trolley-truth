"""Send one prompt to Claude Haiku through the local Hermes login. stdin: JSON {system, user, max_tokens}; stdout: JSON {text, usage}.

Only used on the machine that runs the daily pipeline; there is no key in this repository. HERMES_AGENT_DIR points at the
Hermes checkout. Any other program with the same stdin/stdout contract can replace it (set TT_LLM_CMD).
Several prompts: one JSON object per line in, one per line out, same order (TT_LLM_PARALLEL workers).
"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.environ.get("HERMES_AGENT_DIR", os.path.expanduser("~/.hermes/hermes-agent")))
import hermes_bootstrap  # noqa: E402,F401
from agent.auxiliary_client import call_llm  # noqa: E402

MODEL = os.environ.get("TT_LLM_MODEL", "claude-haiku-4-5")


def one(line: str) -> str:
    try:
        q = json.loads(line)
        r = call_llm(provider="anthropic", model=MODEL, max_tokens=q.get("max_tokens", 8000), timeout=180,
                     messages=[{"role": "system", "content": q["system"]}, {"role": "user", "content": q["user"]}])
        u = getattr(r, "usage", None)
        return json.dumps({"text": r.choices[0].message.content,
                           "usage": {"in": getattr(u, "prompt_tokens", 0), "out": getattr(u, "completion_tokens", 0)}})
    except Exception as e:  # one failed batch must not lose the others
        return json.dumps({"error": f"{type(e).__name__}: {e}"[:300]})


if __name__ == "__main__":
    lines = [x for x in sys.stdin if x.strip()]
    with ThreadPoolExecutor(int(os.environ.get("TT_LLM_PARALLEL", "4"))) as ex:
        for out in ex.map(one, lines):
            print(out, flush=True)
