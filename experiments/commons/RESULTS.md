# CM-1 RESULTS — the commons, single turn against evolution

Split: FRESH SEEDS (20261129000 + k, k = 0..29, never run before), EXPLORATORY model. Stamp 2026-11-29T04:02:00.785Z; organ sha256 `87e7e02992c25dda64ab3ad304377c60c4808b102945983b9081a960c31fe41b`.
This is what FOLLOWS inside the model from declared conditions; it is not evidence about human groups (PREREG §0).

| prediction | held | detail |
|---|---|---|
| P1 | HELD | all-cap dies at round 5; cap weakly dominant: true |
| P2 | HELD | NONE alive 0/720 |
| P3 | HELD | ALL6 269/720 0.339,0.410 vs NONE 0.000,0.005 |
| P4-information | HELD | ALL6-information 120/720 0.141,0.196 |
| P4-importance | **FALSIFIED** | ALL6-importance 269/720 0.339,0.410 |
| P4-reputation | HELD | ALL6-reputation 42/720 0.043,0.078 |
| P4-communication | HELD | ALL6-communication 0/720 0.000,0.005 |
| P4-monitoring | HELD | ALL6-monitoring 170/720 0.207,0.268 |
| P4-capital | HELD | ALL6-capital 0/720 0.000,0.005 |
| P5-information | HELD | information alone 0/720 |
| P5-importance | HELD | importance alone 0/720 |
| P5-reputation | HELD | reputation alone 0/720 |
| P5-communication | HELD | communication alone 0/720 |
| P5-monitoring | HELD | monitoring alone 0/720 |
| P5-capital | HELD | capital alone 0/720 |
| P6-information | HELD | freq real 0.628 null 0.500 p 0.00040 (n 30/30) |
| P6-importance | **FALSIFIED** | freq real 0.535 null 0.460 p 0.02010 (n 30/30) |
| P6-reputation | HELD | freq real 0.729 null 0.496 p 0.00010 (n 30/30) |
| P6-communication | HELD | freq real 0.840 null 0.492 p 0.00010 (n 30/30) |
| P6-monitoring | HELD | freq real 0.632 null 0.492 p 0.00010 (n 30/30) |
| P6-capital | HELD | freq real 0.936 null 0.492 p 0.00010 (n 30/30) |
| P7 | HELD | late deaths per group-season real 0.0667 0.0654,0.0681 null 0.9427 0.9415,0.9439 |
| P8 | HELD | extinct 30/30 |
| P9 | **FALSIFIED** | spearman 0.829; survival by n 3:0.075 5:0.200 6:0.374 10:0.386 15:0.328 30:0.424 |

## Fixed institutions (24 groups x 20 seasons x 30 seeds)

| arm | alive / started | Wilson 95% | late deaths | yield / MSY |
|---|---|---|---|---|
| NONE | 0 / 720 | 0.000–0.005 | 0 | 2.291 |
| ALL6 | 269 / 720 | 0.339–0.410 | 6 | 1.061 |
| ALL6 − information | 120 / 720 | 0.141–0.196 | 91 | 1.057 |
| ALL6 − importance | 269 / 720 | 0.339–0.410 | 6 | 1.059 |
| ALL6 − reputation | 42 / 720 | 0.043–0.078 | 82 | 1.285 |
| ALL6 − communication | 0 / 720 | 0.000–0.005 | 0 | 2.283 |
| ALL6 − monitoring | 170 / 720 | 0.207–0.268 | 105 | 0.978 |
| ALL6 − capital | 0 / 720 | 0.000–0.005 | 275 | 1.696 |
| information alone | 0 / 720 | 0.000–0.005 | 0 | 2.283 |
| importance alone | 0 / 720 | 0.000–0.005 | 0 | 2.291 |
| reputation alone | 0 / 720 | 0.000–0.005 | 0 | 2.291 |
| communication alone | 0 / 720 | 0.000–0.005 | 76 | 1.892 |
| monitoring alone | 0 / 720 | 0.000–0.005 | 0 | 2.291 |
| capital alone | 0 / 720 | 0.000–0.005 | 0 | 2.291 |

## Evolution from a random start (200 seasons; REAL = group selection, NULL = revive)

| condition | REAL freq | NULL freq | diff | p (one-sided, 10,000 perms) | selected (p < 0.05/6) |
|---|---|---|---|---|---|
| information | 0.628 | 0.500 | 0.128 | 0.00040 | yes |
| importance | 0.535 | 0.460 | 0.075 | 0.02010 | **no** |
| reputation | 0.729 | 0.496 | 0.233 | 0.00010 | yes |
| communication | 0.840 | 0.492 | 0.349 | 0.00010 | yes |
| monitoring | 0.632 | 0.492 | 0.140 | 0.00010 | yes |
| capital | 0.936 | 0.492 | 0.444 | 0.00010 | yes |

Extinct worlds: REAL 2/30, NULL 0/30. From nothing: 30/30 extinct.

## Sensitivity (exploratory, no prediction): monitoring levy 1 a member a round

- information: freq 0.668, p 0.00010
- importance: freq 0.489, p 0.17788
- reputation: freq 0.722, p 0.00010
- communication: freq 0.822, p 0.00010
- monitoring: freq 0.440, p 0.91961
- capital: freq 0.942, p 0.00010
- extinct 2/30
