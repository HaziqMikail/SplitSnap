from app.split_math import allocate_proportionally, compute_split_summary


def test_two_people_no_shared_items():
    split = {
        "participants": [{"id": "a", "name": "Ali"}, {"id": "b", "name": "Bala"}],
        "items": [
            {"id": "1", "name": "Laksa", "price_sen": 1200, "claimed_by": ["a"]},
            {"id": "2", "name": "Nasi Goreng", "price_sen": 1800, "claimed_by": ["b"]},
        ],
        "service_charge_sen": 300,
        "tax_sen": 180,
    }
    res = compute_split_summary(split)
    assert res["unclaimed_count"] == 0
    assert res["unclaimed_sen"] == 0

    ali, bala = res["people"]
    assert ali["item_sen"] == 1200
    assert ali["service_sen"] == 120
    assert ali["tax_sen"] == 72
    assert ali["total_sen"] == 1392

    assert bala["item_sen"] == 1800
    assert bala["service_sen"] == 180
    assert bala["tax_sen"] == 108
    assert bala["total_sen"] == 2088
    assert ali["total_sen"] + bala["total_sen"] == 3480


def test_three_people_one_shared_dish_largest_remainder():
    split = {
        "participants": [
            {"id": "a", "name": "A"},
            {"id": "b", "name": "B"},
            {"id": "c", "name": "C"},
        ],
        "items": [
            {"id": "1", "name": "Shared Platter", "price_sen": 1000, "claimed_by": ["a", "b", "c"]},
        ],
        "service_charge_sen": 100,
        "tax_sen": 60,
    }
    res = compute_split_summary(split)
    totals = [p["total_sen"] for p in res["people"]]
    assert sum(totals) == 1160
    assert sorted(totals) == [386, 386, 388] or sorted(totals) == [386, 387, 387]


def test_zero_tax_and_zero_service_charge():
    split = {
        "participants": [{"id": "a", "name": "A"}, {"id": "b", "name": "B"}],
        "items": [{"id": "1", "name": "Teh Tarik", "price_sen": 500, "claimed_by": ["a", "b"]}],
        "service_charge_sen": 0,
        "tax_sen": 0,
    }
    res = compute_split_summary(split)
    assert [p["total_sen"] for p in res["people"]] == [250, 250]


def test_unclaimed_items_and_zero_claim_participant():
    split = {
        "participants": [{"id": "a", "name": "A"}, {"id": "b", "name": "B"}],
        "items": [
            {"id": "1", "name": "Mee", "price_sen": 1000, "claimed_by": ["a"]},
            {"id": "2", "name": "Kuih", "price_sen": 450, "claimed_by": []},
        ],
        "service_charge_sen": 100,
        "tax_sen": 60,
    }
    res = compute_split_summary(split)
    assert res["unclaimed_count"] == 1
    assert res["unclaimed_sen"] == 450
    assert res["people"][0]["total_sen"] == 1160
    assert res["people"][1]["total_sen"] == 0


def test_allocate_proportionally_odd_amounts():
    shares = allocate_proportionally(100, [1, 1, 1])
    assert sum(shares) == 100
    assert sorted(shares) == [33, 33, 34]
