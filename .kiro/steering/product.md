# Steering — product

## What Signal Kit is
Signal Kit is a skeleton for declaring haptic/sound/light signals as data. A signal is a rhythm (alternating on/off milliseconds), a meaning, and a priority. The kit validates every signal and enforces that every pair in a set is far enough apart to be told apart by touch. The same rhythm plays as vibration, tone, or light on any device.

## Users and apps
Two apps are built on the shared skeleton.

**Alert Receiver** — for people who may not hear a siren or read a screen in time. It watches one US state or the user's location every 60 seconds and plays the most urgent new signal automatically. It reads live CAP alerts from the US National Weather Service, maps the standard CAP `responseType` (Evacuate, Shelter, Execute/Avoid, Prepare/Monitor, AllClear) to a signal, raises severe + immediate alerts to at least *act*, never reads a Cancel as all-clear, and shows the official alert text unchanged. It is a demo of a signal layer, not an alerting service.

**Pace Coach** — for runners who keep their eyes and ears on the road. It buzzes "speed up" or "slow down" only when the runner leaves the pace band, never repeats the same advice within 20 seconds, and cues turns and the stop along a route.

Two supporting tools round out the kit:
- **Kit Designer** — describe a new signal; the skeleton proposes the rhythm farthest from every existing signal, shows the full distance matrix, and refuses when the kit is full.
- **Can you tell them apart?** — a blind confusion test: signals play without names, the user picks the meaning, and a confusion table plus a 95% Wilson interval shows which pairs real hands mix up. Answers stay in the browser.

## Product rules
- Never shorten, reword, or translate an official alert. Show the original text unchanged; the signal only says which kind of alert it is.
- Every signal must pass `checkKit` before it ships. No exceptions for "temporary" patterns.
- Only CAP messages with status `Actual` may raise a signal. Test, Exercise, System, Draft, and unknown statuses are shown but stay silent.
- A Cancel withdraws one message; it is never read as all-clear.
- No server, no API keys in the static site.
- English UI, plain words, large touch targets.
