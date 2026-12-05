# Hack the Waveform: concepts (round 1)

Event: Hack the Waveform (Devpost; Silicon Hills Project x Sensor Bio), Dec 4-6 2026. Due Sun Dec 6, 4:00 PM CST.
Judging: Creativity 35, Sensor Bio SDK and biometric data 25, Working demo 20, Polish 20. Kickoff slide also asks: inventive, solves a real problem, health outcome. No medical claims.
Excluded on Toyeshh's word: the six starter ideas on the kickoff slide (heartbeat music, HR running playlist, breathing-controlled game, sleep during finals, recovery coach or fatigue alert, study planner that adjusts when tired).

Data on hand (org 408aadaa, pseudonymous IDs, about 24 people across every team):
- Nov 24 to Dec 4: per-minute activity, all-day biometrics (HR, resp rate, HRV RMSSD, SpO2), sleeps with 30 s stage lists, sleep and recovery and circadian and activity scores, survey ratings and tags, workouts.
- Nov 26 to Dec 5: raw PPG (green, red, IR at 50 Hz), accelerometer and gyro (50 Hz), beat-to-beat intervals, skin temperature (per minute). Dec 3 to 5 covers the hackathon's Friday kickoff and Friday night.
- Thanksgiving (Nov 26) sits inside the window.
- Live: Sensor Bio REST API (org key) and the iOS SDK (live hr, bbi, ppg streams over BLE).

Every concept is a browser product fed by the REST API plus the export. "Signups" means accounts beyond the Sensor Bio org keys the team already has.

---

## 1. Body Clock (your body's real time zone)
- **Hook:** "It's 7 PM in Austin. Half this room's bodies think it's 3 PM." Every body runs its own clock, and skin temperature gives it away.
- **Wow:** a globe with one pin per person, placed in the time zone their body actually lives in (fit from skin temperature, heart rate, activity and sleep timing). Only a few pins land on Austin.
- **Core loop:** You open your body's time zone to see how far your clock has drifted from the one on your wall, then watch it move day by day.
- **Data:** skin temp curve (distal temp rises before sleep), sleeping HR minimum, sleep midpoint, activity onset. Cosinor fit per day. Uses the rare columns (temperature) most teams skip.
- **Signups:** none.
- **Risk:** medium. Fitting a stable phase from one wrist temp signal per day is noisy; fall back to sleep midpoint plus HR nadir, which always works.

## 2. In Sync (hearts reveal who sat together)
- **Hook:** "We never told it who was on which team. Their heartbeats did."
- **Wow:** from Friday kickoff data alone, a graph clusters people by heart-rate synchrony, and the clusters match the real teams.
- **Core loop:** You scrub a moment of the weekend to see whose hearts moved together and why.
- **Data:** everyone's minute HR and BBI on Dec 4 to 5, cross-correlation, plus step bursts (walking in together).
- **Signups:** none.
- **Risk:** high. The synchrony signal may be weak; we only know our own team for ground truth.

## 3. Hackathon Heartbeat (the event's nervous system)
- **Hook:** "At 6:04 PM Friday, nineteen hearts jumped at once." The prize slide.
- **Wow:** a scrubbable timeline of this weekend for the whole room: kickoff, pizza, the 3 AM slump, who slept, with the live judging moment added on stage.
- **Core loop:** You drag through the weekend to watch the room's heart rate, sleep debt and steps rise and fall around each event.
- **Data:** everyone's HR, HRV, steps, skin temp, sleep Dec 3 to 5; anonymized aggregates.
- **Signups:** none.
- **Risk:** low. Lag: REST data appears only after each band syncs.

## 4. Heartprint (your pulse is a password)
- **Hook:** "Ten seconds of your pulse is as unique as your fingerprint."
- **Wow:** play a 10 s PPG clip from a mystery person; the app names them out of 20.
- **Core loop:** You drop in a clip of pulse to see whose heart it is and what makes it theirs.
- **Data:** raw 50 Hz PPG pulse morphology plus BBI and HRV features; small classifier.
- **Signups:** none.
- **Risk:** high. Wrist PPG identification across 20 people may land under 50%. Health angle is privacy, not health.

## 5. Body Weather (DROPPED: a BodyWeather app already uses this metaphor; see research.md) (a forecast for your body)
- **Hook:** a TV weather report, but the map is your body: cold fronts of bad sleep, pressure from stress, a heat wave from a fever-free warm skin day.
- **Wow:** an animated "weather map" of the whole cohort with fronts sweeping across, and a 3-day personal forecast card.
- **Core loop:** You check today's body forecast to plan what to ask of yourself.
- **Data:** sleep, recovery, HRV trend, skin temp deviation, activity load.
- **Signups:** none.
- **Risk:** medium. Forecasting from 10 days is thin; must be honest that it's a trend, not a prediction.

## 6. Doomscroll Detector (2 AM, still awake)
- **Hook:** "At 2:13 AM you were lying perfectly still. Your heart said you were not asleep."
- **Wow:** a night strip showing the exact minutes in bed but awake (still wrist, raised HR, no sleep onset): "revenge bedtime procrastination", with hours lost across the room.
- **Core loop:** You look at last night's lost minutes to see when bed stopped meaning sleep.
- **Data:** accelerometer stillness, HR, sleep onset and stage list, time in bed.
- **Signups:** none.
- **Risk:** medium. Phone use isn't measured; we infer awake-and-still, which we must word carefully.

## 7. Body Literacy (guess what happened)
- **Hook:** "Your body kept a diary. Can you read it?"
- **Wow:** players see an anonymous day's traces and guess the event (exam, workout, party, flight, Thanksgiving dinner), then the reveal.
- **Core loop:** You read a day of someone's signals to guess what they were doing while the clock runs.
- **Data:** HR, HRV, steps, temp, sleep, workouts; survey tags as answers.
- **Signups:** none.
- **Risk:** medium. Needs labeled moments; we have workout labels and our own team's diaries.

## 8. Turkey Coma Index (Thanksgiving, measured)
- **Hook:** "We have heart data on 20 people through Thanksgiving dinner."
- **Wow:** the room's resting HR rising after the meal and the worst sleep of the week, plotted against an ordinary Thursday.
- **Core loop:** You pick a holiday or big night to see how it bent your sleep and heart.
- **Data:** Nov 26 vs baseline days, HR, sleep, temp.
- **Signups:** none.
- **Risk:** low build, low depth. One story, not a product.

## 9. Night Film (a night's sleep, as a short film)
- **Hook:** every night is a dive: light sleep near the surface, deep sleep in the dark.
- **Wow:** a generated 20 s animated dive through last night: depth from sleep stage, bubbles from movement, a glow pulse at heart rate.
- **Core loop:** You watch last night as a film to see how deep you went.
- **Data:** 30 s sleep stages, HR, accelerometer, arousals.
- **Signups:** none.
- **Risk:** low. Pretty but thin on "solves a problem".

## 10. Stress Receipts
- **Hook:** a printed receipt for your week, itemized: "Tue 10:14 AM, unknown event, minus 22 ms HRV."
- **Wow:** a thermal-paper receipt per person with a total and a "change due" in sleep.
- **Core loop:** You read your week's receipt to see what cost you the most.
- **Data:** HRV dips, HR spikes when still, sleep loss.
- **Signups:** none.
- **Risk:** low. Cute but close to existing "week in review" apps.

## 11. Waveform Wrapped (DROPPED: Wrapped clones are everywhere)
- **Hook:** Spotify Wrapped, for your body.
- **Wow:** a swipeable story: your calmest hour, your top heart day, your body's genre.
- **Core loop:** You swipe through your two weeks to find your records.
- **Data:** everything summarized.
- **Signups:** none.
- **Risk:** low build. Originality low; many "Wrapped" clones exist.

## 12. Pulse Garden (a shared living garden)
- **Hook:** the team's bodies grow one garden; good sleep waters it, steps make it bloom.
- **Wow:** three bands grow one garden over two weeks, time-lapsed.
- **Core loop:** You check the garden to see how the team's bodies are doing together.
- **Data:** sleep, steps, recovery.
- **Signups:** none.
- **Risk:** low. Gamified-habit apps are common.

## 13. Off-Day Early Signal (DROPPED: near-clone of baseline anomaly apps, plus medical-claim risk)
- **Hook:** "Your skin got warmer and your resting heart rose two days before you felt off."
- **Wow:** a timeline that flags deviation from your own baseline in temp, RHR and HRV.
- **Core loop:** You check your baseline drift to see if today is unusual for you.
- **Data:** skin temp, RHR, HRV, resp rate.
- **Signups:** none.
- **Risk:** high on rules. Reads as illness detection, a medical claim. Drop unless framed purely as "unusual for you".

## 14. Wrist Signature (how you move)
- **Hook:** "You walk like nobody else."
- **Wow:** gait and fidget signatures from the wrist IMU, drawn as a spirograph per person.
- **Core loop:** You record a walk to see your movement signature.
- **Data:** 50 Hz accel and gyro.
- **Signups:** none.
- **Risk:** medium. Wrist gait is noisy, and health value is thin.

## 15. Lifelines (two weeks of a room, as a sculpture)
- **Hook:** twenty bodies, two weeks, one object.
- **Wow:** a 3D woven sculpture where each person is a ribbon, thickness by HR, color by sleep; spin it in the browser.
- **Core loop:** You turn the sculpture to find yourself and your nights.
- **Data:** everyone's HR, sleep, steps.
- **Signups:** none.
- **Risk:** medium. Art, weak problem.

## 16. Pulse Dice (true randomness from your heart)
- **Hook:** "The fairest coin flip is the jitter between two heartbeats."
- **Wow:** a random number generator seeded only by BBI jitter, with a live fairness test.
- **Core loop:** You flip with your pulse to settle a decision.
- **Data:** BBI least significant digits.
- **Signups:** none.
- **Risk:** low. No health outcome.

## 17. Calibration (do you know how you slept?)
- **Hook:** "Everyone thinks they slept fine."
- **Wow:** your guessed sleep score vs the measured one, with your bias over time and the room's.
- **Core loop:** You guess last night before seeing it, to train your sense of your own body.
- **Data:** survey sleep quality and energy vs sleep and recovery scores.
- **Signups:** none.
- **Risk:** medium. Survey fields are sparse in the export.

## 18. Social Jet Lag Exchange (FOLDED into 1: Ultrahuman and RingConn ship it standalone)
- **Hook:** "Weekends cost you a flight to Denver and back."
- **Wow:** weekday vs weekend sleep midpoint shown as flights on a map, with jet-lag miles per person.
- **Core loop:** You see each week's round trip to see what your schedule costs your body.
- **Data:** sleep onset and wake times, temp.
- **Signups:** none.
- **Risk:** low. Overlaps concept 1; could be one of its features.

## 19. The Quiet Hour Finder
- **Hook:** "Your body has one hour a day when it's calm. Most people never use it."
- **Wow:** finds each person's recurring highest-HRV, low-HR waking window and blocks it on a calendar.
- **Core loop:** You get your calm window to put focused work or rest there.
- **Data:** HRV and HR by hour of day, activity.
- **Signups:** Google Calendar (optional).
- **Risk:** low. Near the excluded study-planner idea; must stay about calm, not tiredness.

## 20. Duet (FOLDED into 2)
- **Hook:** "Some people calm you down. Now you can see it."
- **Wow:** pick two people; see when their heart rates moved together over two weeks and on which days.
- **Core loop:** You pair yourself with someone to see when your bodies were in step.
- **Data:** minute HR cross-correlation, co-located step bursts.
- **Signups:** none.
- **Risk:** medium. Overlaps concept 2.

---
Originality searches: see `research.md` (filled by the research pass).
