from __future__ import annotations

from typing import Any


def allocate_proportionally(total_to_distribute: int, weights: list[int]) -> list[int]:
    """Distribute an integer amount proportionally using the largest-remainder method."""
    n = len(weights)
    if n == 0 or total_to_distribute == 0:
        return [0] * n

    sum_weights = sum(weights)
    if sum_weights == 0:
        return [0] * n

    exact = [(total_to_distribute * w) / sum_weights for w in weights]
    floors = [int(x) for x in exact]
    remainder = total_to_distribute - sum(floors)

    order = sorted(
        range(n),
        key=lambda i: (exact[i] - floors[i], -i),
        reverse=True,
    )
    for i in range(remainder):
        floors[order[i]] += 1

    return floors


def compute_split_summary(split: dict[str, Any]) -> dict[str, Any]:
    """Compute per-person item, service charge, tax, and total in integer sen."""
    participants = split.get("participants", [])
    items = split.get("items", [])
    tax_sen = int(split.get("tax_sen", 0))
    service_charge_sen = int(split.get("service_charge_sen", 0))

    p_map: dict[str, dict[str, Any]] = {}
    for p in participants:
        pid = p["id"]
        p_map[pid] = {
            "id": pid,
            "name": p.get("name") or "Guest",
            "item_sen": 0,
            "service_sen": 0,
            "tax_sen": 0,
            "total_sen": 0,
        }

    unclaimed_count = 0
    unclaimed_sen = 0

    for item in items:
        price_sen = int(item.get("price_sen", 0))
        claimers = [pid for pid in item.get("claimed_by", []) if pid in p_map]
        if not claimers:
            unclaimed_count += 1
            unclaimed_sen += price_sen
            continue

        shares = allocate_proportionally(price_sen, [1] * len(claimers))
        for pid, share in zip(claimers, shares):
            p_map[pid]["item_sen"] += share

    people = [p_map[p["id"]] for p in participants]
    weights = [p["item_sen"] for p in people]

    service_shares = allocate_proportionally(service_charge_sen, weights)
    tax_shares = allocate_proportionally(tax_sen, weights)

    for person, svc, tx in zip(people, service_shares, tax_shares):
        person["service_sen"] = svc
        person["tax_sen"] = tx
        person["total_sen"] = person["item_sen"] + svc + tx

    return {
        "people": people,
        "unclaimed_count": unclaimed_count,
        "unclaimed_sen": unclaimed_sen,
        "claimed_subtotal_sen": sum(weights),
    }
