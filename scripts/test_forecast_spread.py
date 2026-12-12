"""Quick self-check for forecast_spread.py: cd scripts && python3 test_forecast_spread.py"""
import datetime as dt
import numpy as np
from forecast_spread import HORIZON, build_features, weighted_mean

nan = np.nan
# 3 counties x 5 weeks; county 2 never reports (a blind spot)
L = np.array([[1, 3, nan], [2, 4, nan], [3, 5, nan], [4, 6, nan], [5, 7, nan]], float)
pop = np.array([100.0, 300.0, 50.0])
A = (np.ones((3, 3)) - np.eye(3)) * pop[None, :]   # everyone neighbors everyone

nb, cnt = weighted_mean(L, A)
assert nb[0, 0] == 3 and nb[0, 1] == 1                  # each sees only the other reporter
assert nb[0, 2] == (1 * 100 + 3 * 300) / 400            # blind spot: weighted mean of both
assert cnt[0].tolist() == [1, 1, 2]

weeks = [dt.date(2025, 1, 4) + dt.timedelta(weeks=i) for i in range(5)]
f, y = build_features(L, A, A, pop, np.zeros(3), weeks, "COVID-19")
assert y[0, 0] == L[HORIZON, 0] and np.isnan(y[-1, 0])  # target = level HORIZON weeks later
assert f["own_d2"][2, 1] == 5 - 3 and np.isnan(f["own_d2"][1, 1])
assert np.isnan(f["own_now"][0, 2]) and f["nb_now"][0, 2] == nb[0, 2]
print("ok")
