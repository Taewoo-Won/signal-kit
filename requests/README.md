Write one file per new signal, e.g. `requests/low-battery.md`:

    kit: pace
    meaning: Your phone battery is below 10 %
    urgency: low

The `new-signal` hook turns it into a pattern and keeps it only if every test still passes.
