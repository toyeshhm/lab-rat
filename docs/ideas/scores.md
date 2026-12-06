# Scores (round 1)

Three independent judges, each reading only `concepts.md`:
- **J1:** Sensor Bio product lead (data and SDK novelty).
- **J2:** Austin founder and repeat hackathon judge (story, live demo, would people use it).
- **J3:** biomedical engineering professor (signal soundness, health value). Ran on Opus.

**How the total is built.** Event score = 0.35 creativity + 0.25 SDK and data + 0.20 demo + 0.20 polish, which is the event's own 35/25/20/20, out of 10. Total = 0.8 × event score + 0.1 × originality + 0.1 × health (the kickoff slide's health box). Weights add to 1.0. Every cell is the average of the three judges. There are no separate tracks: one prize ladder (1st $2,500 plus a Sensor Bio internship, 2nd $1,500, 3rd $1,000), so track value is equal across concepts and left out.

| # | Concept | Creat | SDK/data | Demo | Polish | Health | Orig | Event | **Total** |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Body Clock | 8.7 | 8.3 | 6.3 | 8.3 | 7.3 | 8.3 | 8.05 | **8.01** |
| 6 | Doomscroll Detector (rename: awake in bed) | 7.3 | 7.0 | 7.0 | 7.0 | 8.0 | 6.7 | 7.12 | **7.16** |
| 3 | Hackathon Heartbeat | 6.7 | 6.7 | 8.0 | 7.3 | 4.3 | 5.3 | 7.07 | **6.62** |
| 2 | In Sync | 8.3 | 7.0 | 3.7 | 6.3 | 3.0 | 8.3 | 6.67 | **6.47** |
| 7 | Body Literacy | 7.0 | 6.0 | 5.7 | 6.7 | 4.7 | 7.0 | 6.42 | **6.30** |
| 9 | Night Film | 5.7 | 5.3 | 7.7 | 8.7 | 4.3 | 5.0 | 6.58 | **6.20** |
| 4 | Heartprint | 7.3 | 8.7 | 4.0 | 5.7 | 1.7 | 6.7 | 6.67 | **6.17** |
| 14 | Wrist Signature | 6.7 | 7.0 | 5.0 | 7.3 | 2.7 | 6.7 | 6.55 | **6.17** |
| 18 | Social Jet Lag Exchange | 5.7 | 5.7 | 7.3 | 7.0 | 6.3 | 4.3 | 6.27 | **6.08** |
| 5 | Body Weather | 6.0 | 5.0 | 6.3 | 7.7 | 5.3 | 4.3 | 6.15 | **5.89** |
| 17 | Calibration | 6.0 | 4.7 | 6.0 | 6.0 | 7.3 | 5.7 | 5.67 | **5.83** |
| 10 | Stress Receipts | 5.0 | 5.0 | 8.0 | 7.7 | 4.3 | 4.0 | 6.13 | **5.74** |
| 15 | Lifelines | 6.3 | 4.7 | 5.3 | 8.3 | 2.0 | 5.7 | 6.12 | **5.66** |
| 16 | Pulse Dice | 5.7 | 5.0 | 8.0 | 6.0 | 1.0 | 6.3 | 6.03 | **5.56** |
| 20 | Duet | 5.7 | 5.7 | 5.7 | 6.0 | 4.0 | 5.3 | 5.73 | **5.52** |
| 19 | Quiet Hour Finder | 4.3 | 5.3 | 7.3 | 5.7 | 6.0 | 3.3 | 5.45 | **5.29** |
| 8 | Turkey Coma Index | 4.0 | 4.3 | 8.3 | 5.3 | 4.3 | 5.0 | 5.22 | **5.11** |
| 13 | Off-Day Early Signal | 4.0 | 6.0 | 6.3 | 5.0 | 4.0 | 3.7 | 5.17 | **4.90** |
| 12 | Pulse Garden | 3.7 | 3.0 | 7.3 | 7.0 | 4.3 | 2.7 | 4.90 | **4.62** |
| 11 | Waveform Wrapped | 3.0 | 3.7 | 8.3 | 7.0 | 3.0 | 1.7 | 5.03 | **4.49** |

Top 3 by each judge:
- J1: Body Clock, Heartprint, Doomscroll Detector.
- J2: Body Clock, Doomscroll Detector, Hackathon Heartbeat.
- J3: Body Clock, Doomscroll Detector (renamed), Calibration. J3 notes Hackathon Heartbeat edges out Calibration on event weights alone.

## Checked against the data (coordinator, Dec 5)

- **Body Clock:** wrist skin temp has a clear daily rhythm in 19 of 20 people, peaking between 1 AM and 10 AM local. Sleep midpoints spread from 3.6 to 8.6 h. The spread is real, so the globe pins will scatter. One band swings 14 °C, likely off-wrist, so we filter by wear. J3: don't lean on temperature alone; combine it with sleep midpoint and the nightly HR minimum.
- **Hackathon Heartbeat:** 9 people have BBI around Friday's 6 PM kickoff. Six of them rise between 6:10 and 6:20 PM, for example 74→112 and 106→124 bpm. The moment is in the data.
- **J3's science notes:** "doomscroll" claims phone use the band can't see, so call it awake in bed. In Sync is mostly shared activity unless detrended. Pulse Dice's BBI digits are quantized at 20 ms, not random.

## Switch (Dec 5, 6:40 PM)

After Body Clock was scaffolded, Toyeshh switched the entry to Lab Rat (concept from the second idea round, est. 7.4). The Body Clock pitch and scaffold stay in git history.
