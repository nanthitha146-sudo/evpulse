import numpy as np

# 1. Create 3000 practice trips
rng = np.random.default_rng(1)
n = 3000
speed = rng.uniform(20, 110, n)
temp = rng.uniform(10, 45, n)
ac = rng.integers(0, 2, n)
people = rng.integers(1, 6, n)

# 2. Energy used per km (simulated)
wh = 100 + 8*speed**2/1000 + 0.9*abs(temp-25) + 15*ac + 4*people + rng.normal(0, 5, n)

# 3. Train on 2400 trips
X = np.column_stack([np.ones(n), speed**2/1000, abs(temp-25), ac, people])
coef = np.linalg.lstsq(X[:2400], wh[:2400], rcond=None)[0]

# 4. Test on the other 600 trips
error = np.mean(abs(X[2400:] @ coef - wh[2400:]))

print("MODEL =", [round(float(c), 2) for c in coef])
print("Average error (Wh/km):", round(float(error), 1))