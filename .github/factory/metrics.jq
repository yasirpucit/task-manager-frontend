# Agent metrics from a claude-code-action execution file (a JSON array of SDK
# messages). Missing values become null.
(map(select(.type == "system" and .subtype == "init")) | first) as $init
| (map(select(.type == "result")) | last) as $result
| {
    model: $init.model,
    num_turns: $result.num_turns,
    duration_ms: $result.duration_ms,
    total_cost_usd: $result.total_cost_usd
  }
