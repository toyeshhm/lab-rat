# Hack the Waveform: research pass

Method: WebSearch (standard) and WebFetch, signed out. Devpost returns HTTP 403 to plain fetch, so Devpost pages were seen only as search snippets. Winner evidence is therefore thin: most Devpost wearable projects found do not show a prize in the snippet. Nothing below is invented; items marked "unverified" are snippet-only.

## Part 1: What wins

### Hack the Waveform itself
No public Devpost page or gallery found. Searches "Hack the Waveform Sensor Bio Silicon Hills Project devpost" returned nothing relevant. A direct fetch of devpost.com search returned 403. No earlier Sensor Bio hackathon found.

### Past winners and relevant entries (confirmed prize only where stated)

1. Chase.io, IC Hack 2023 (Imperial College), winner "Most Innovative Hack using Health Data". Hook: a location game where you absorb weaker players based on heart-rate level. Wearable data: heart rate. Demo details beyond that not given. Source: https://www.tryterra.co/blog/ic-hack-2023-e0d22b583564
2. EpiSensor, IC Hack 2023, runner-up. Hook: iOS app that detects seizures from a wearable, built in 24 hours. Same source as above.
3. Insomniax, MIT Grand Hack 2019, Department of Veterans Affairs award. Hook: sleep help for veterans, Galaxy Watch HR, sleep and stress plus a nightly questionnaire, server-side recommendations. Demo: web app running on watches handed to attendees. Source: https://developer.samsung.com/sdp/blog/en-us/2019/09/16/samsung-at-the-mit-grand-hack-part-2-insomniax
4. Hack !T (Algeria 2022), Terra challenge: OddCode 1st, NPM Init Mate 2nd (Habito: gamified habits from Terra data plus chronic-disease prediction), Bits n Bytes 3rd. Unclear which used wearable data beyond Habito. Sources: https://tryterra.co/blog/our-first-hackathon-challenge-dcea6ea12a82 and https://tryterra.co/blog/hackathon-terra-challenge-npm-init-mate-interview-f7374ce0acfa
5. MedHacks "Cardio Clarity" (Terra data, heart-risk heads-up). Prize not confirmed from snippet. Source: https://tryterra.co/blog/medhacks-using-wearables-to-predict-heart-attacks
6. Terra at TreeHacks 2025: the sponsor prize was framed as "build the ultimate performance-enhancing hack" using wearable data, and projects not using Terra's data were penalized. No winner named in what I saw. Seen via search snippet only (Terra blog family: https://tryterra.co/blog/Terra-at-hack-mit for the HackMIT version of the challenge).
7. Samsung-sponsored Out-of-Pocket Healthcare Hardware Hackathon 2026: project areas were AI coaching, remote monitoring, recovery tracking, interoperability. No winners named. https://developer.samsung.com/health/blog/en/2026/06/10/samsung-sponsors-health-tech-hackathon
8. Heartful, Hack the North 2018 (wearable emergency/stress detection). Repo: https://github.com/rrangith/Heartful. Prize not confirmed.

Devpost entries seen in snippets only, prize unverified: CalmCue https://devpost.com/software/calmcue (HR stream plus calendar context), HeartJam https://devpost.com/software/heartjam (BPM sets music tempo), Heart Tempo https://devpost.com/software/heartempo, StressOS https://devpost.com/software/stressos-3m70st, Immortal https://devpost.com/software/immortal-nzbtml (HealthKit baselines, z-score anomalies), Hachi https://devpost.com/software/hatchi, PulseParty https://devpost.com/software/pulseparty, Mood Ring https://devpost.com/software/mood-ring-a-heart-rate-tracker-for-anxiety.

### Patterns
- Most visible wearable hackathon entries are single-user stress, sleep, recovery or heart-risk coaches. That is the crowded middle; the starter ideas on the kickoff slide are the same lane.
- The confirmed winners with a clear hook were playful or unexpected uses of the signal (Chase.io's HR-driven game) or a narrow named user with a sponsor-matched need (Insomniax for veterans).
- Sponsor prizes reward actual use of the sponsor's data path (Terra penalized entries that skipped it). Expect the same for Sensor Bio's SDK/API.
- Live demo on real wearables handed to attendees (Insomniax) is a repeated pattern; here we have the real band data.
- Honesty about limits: academic sources show wrist-PPG identification drops in cross-session tests (about 20% EER in an Oxford study, https://ora.ox.ac.uk/objects/uuid:af24f330-4bb1-40da-a3eb-0a9c20a02b0c/files/s73666465v). Concept 4 must report held-out-night accuracy.

### What Sensor Bio publishes
- CEO Bruce Smith quotes: the data behind most health tech is "filtered, estimated, and frankly unreliable"; "If that signal is wrong, everything built on top of it is wrong." Emphasis on ground-truth, raw signals, evidence-based science. Source: https://www.digitaljournal.com/pr/news/access-newswire/sensor-bio-joins-innovators-network-1248681821.html
- Company claims: raw signals at 15,000 samples per second, open API and SDK, HR, HRV, respiratory rate, SpO2, interbeat interval, sleep, 29 peer-reviewed studies, AHA Innovators' Network member (May 2026). Same source, and https://ahahealthtech.org/collaborator/sensor-bio/ (profile has no developer or API claims).
- sensor.bio redirects to a GoDaddy for-sale page when fetched (not their live site by that URL). No Sensor Bio blog or LinkedIn hackathon post found. LinkedIn company page seen only via search: https://linkedin.com/company/biostrap (appears to be the Biostrap page; relation to Sensor Bio is not confirmed by what I read, so treat as unverified).
- Implication: judges from this company likely reward use of raw, unfiltered signal (PPG, BBI, temperature) and honest handling of signal quality, over a scoring layer on top of their derived metrics.

## Part 2: Originality

### 1. Body Clock
Searches: "body clock circadian phase from skin temperature wearable app github visualize time zone".
Matches: STGram, surface-temperature circadian phase with van der Pol model, shown against destination time zones (https://www.biorxiv.org/content/10.1101/2024.05.21.595254.full.pdf); Wearadian/circalizer (https://circadiaware.github.io/wearadian/docs/Wearadian.html). Also Ultrahuman social jetlag explainer (https://www.ultrahuman.com/science/explainers/social-jetlag/).
Verdict: similar exists in research (differs: a globe of people pinned to the time zone their body lives in, from consumer-wrist data); no product or Devpost match found. Treat as original in presentation.

### 2. In Sync
Searches: "devpost heart rate synchrony between people wearable project"; "devpost hackathon heart rate sync crowd visualization attendees wearables heartbeat of the event".
Matches: Significant Otter (CMU couples HR app, https://www.cmu.edu/news/stories/archives/2021/june/otter-app-helps-communicate.html); BioSync (https://translab.mat.ucsb.edu/works/biosync/); Heart Sense 2.0 and Deep Sync (https://ars.electronica.art/futurelab/en/projects-deep-sync) installations; Polar H10 dyadic sync study (https://www.mdpi.com/1424-8220/26/3/855); PulseParty https://devpost.com/software/pulseparty.
Verdict: similar exists (differs: unsupervised recovery of team membership from synchrony in a real room). Original in claim; high risk of weak signal.

### 3. Hackathon Heartbeat
Searches: same crowd/event search above; "hackathon attendees wearables aggregate heart rate stress during event live dashboard".
Matches: RIT PULSE audience heartbeats (https://www.cs.rit.edu/~jmg/research/pulse.html); BPM Log https://devpost.com/software/bpm-log (simulated). No attendee-aggregate hackathon dashboard found.
Verdict: original for a hackathon-room timeline; art-installation precedent exists for crowd heartbeats.

### 4. Heartprint
Searches: "devpost PPG heartbeat biometric identification wearable"; "github PPG biometric identification ... wrist".
Matches: TrueHeart (20 participants, over 90% claimed, https://www.winlab.rutgers.edu/~yychen/wellbeing_monitoring/TrueHeart%20Continuous%20Authentication%20on%20Wrist-worn%20Wearables%20Using%20PPG-based%20Biometrics.pdf); Know Me by My Pulse (https://arxiv.org/html/2508.13690v1); pitfalls study with code https://github.com/LidiaAlecci/PotentialPitfallsBiometricPPG; seeing-red https://github.com/ssloxford/seeing-red/. No Devpost project found.
Verdict: similar exists (academic; differs: a "name that pulse" party demo out of 20 real people). Original as a hackathon demo. Report cross-night accuracy honestly.

### 5. Body Weather
Searches: "devpost body weather OR health weather forecast wearable sleep HRV project".
Matches: BodyWeather app (https://apps.apple.com/app/bodyweather/id6761437408, daily score shown as weather); Ensta (Product Hunt, 24 h energy forecast); Hachi https://devpost.com/software/hatchi; Immortal https://devpost.com/software/immortal-nzbtml.
Verdict: near-clone of the name and metaphor (BodyWeather app). Drop or rename; the cohort-wide weather-map-with-fronts presentation is the only differentiator.

### 6. Doomscroll Detector
Searches: "revenge bedtime procrastination wearable detect awake in bed still app accelerometer heart rate".
Matches: RISE sleep debt/procrastination content (https://www.risescience.com/blog/sleep-procrastination), SleepScore. No detector found.
Verdict: original. Wording must say "awake and still", not phone use.

### 7. Body Literacy
Searches: "guess game wearable data traces guess what happened that day".
Matches: Welltory self-discovery (reflection tool, https://help.welltory.com/en/articles/15010647-self-discovery-experiment); TinyDoozy https://devpost.com/software/tinydoozy (journal vs wearable data, read-only); Evidation Behaviorgram (https://evidation.com/blog/behind-the-behaviorgram).
Verdict: original as a guessing game; adjacent tools are reflection only.

### 8. Turkey Coma Index
Searches: "Oura OR Whoop Thanksgiving OR holiday sleep heart rate analysis".
Matches: Whoop holiday sleep and alcohol study (https://www.whoop.com/thelocker/holidays-increase-sleep-drinking-alcohol/); Fitbit holiday health stats (https://blog.google/products-and-platforms/devices/fitbit/holiday-health-data-new-year-goals/).
Verdict: similar exists (company blog analyses; differs: our own room, a tool). One story, low depth.

### 9. Night Film
Search: none run beyond the Body Weather and sleep searches (nothing relevant surfaced).
Verdict: not checked directly; sleep visualizations are common. Likely similar exists.

### 10. Stress Receipts
Not searched. Concept itself flags closeness to week-in-review apps.

### 11. Waveform Wrapped
Not searched. "Wrapped for your body" is an established pattern (Oura, Whoop, Fitbit year-in-review, e.g. Fitbit holiday review above). Likely clone class; drop.

### 12. Pulse Garden
Not searched. Gamified-habit apps are common. Likely similar exists.

### 13. Off-Day Early Signal
Search: "devpost body weather..." surfaced Immortal https://devpost.com/software/immortal-nzbtml (baselines plus z-score anomalies). Verdict: similar exists (near-clone of Immortal's baseline-anomaly design), plus medical-claim risk. Drop.

### 14. Wrist Signature
Not searched. Gait ID from wrist IMU is academic. Likely similar exists.

### 15. Lifelines
Not searched. Data sculpture; likely original in form.

### 16. Pulse Dice
Not searched. Heartbeat-seeded RNG is a known idea; no health outcome.

### 17. Calibration
Searches: "subjective vs objective sleep perception app guess your sleep score before seeing wearable calibration".
Matches: research on perceived vs measured sleep (https://arxiv.org/html/2507.19491v1; https://pmc.ncbi.nlm.nih.gov/articles/PMC10346325/). No app with a guess-then-reveal design found.
Verdict: original as a product; strong research backing.

### 18. Social Jet Lag Exchange
Searches: "social jet lag weekend sleep midpoint wearable app jet lag miles visualization".
Matches: Ultrahuman Social Jetlag PowerPlug (https://www.ultrahuman.com/science/bytes/social-jetlag-and-recovery); RingConn adds a Social Jet Lag score (seen in search); Sleep Cycle explainer (https://sleepcycle.com/sleep-talk/social-jetlag).
Verdict: similar exists (differs: flights-on-a-map framing). The metric is already shipped by two ring makers; fold into concept 1.

### 19. Quiet Hour Finder
Searches: "find best focus window HRV by hour of day calendar block app wearable calm window".
Matches: none for the feature; sources warn daytime HRV is noisy (https://medium.com/@altini_marco/what-you-need-to-know-about-heart-rate-variability-hrv-data-collected-during-the-night-eb3913ffdcf); CalmCue https://devpost.com/software/calmcue is the nearest calendar-plus-HR project.
Verdict: original; technical validity risk, and close to the excluded study-planner idea.

### 20. Duet
Searches: covered by concept 2 searches.
Matches: Significant Otter (CMU), Polar H10 dyadic study (MDPI), Heart Tempo https://devpost.com/software/heartempo.
Verdict: similar exists (couples-sync apps and research). Subsumed by concept 2.

## Summary

Clones or near-clones: 5 Body Weather (BodyWeather app), 11 Waveform Wrapped, 13 Off-Day (Immortal plus medical risk); 18 and 20 are near-duplicates of 1 and 2 respectively; 8, 10, 12 are similar-exists, low depth. Cleanest originality: 6, 7, 17, 19, 3, 1 (and 4, 2 as research-backed but risky).
