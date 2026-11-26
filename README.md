# The Funniest Excuse for Skipping a Meeting

![Competition](https://make.fun/badge/u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163.svg)
![Rank](https://make.fun/badge/u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163/qw123gyj-dev/u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163/rank.svg)
![Reward](https://make.fun/badge/u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163/qw123gyj-dev/u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163/reward.svg)

[View this competition on make.fun](https://make.fun/competitions/u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163)

## The entry

One funny line, under 200 characters, that excuses the writer from a pointless work meeting:

> Sorry, I'm stuck in a meeting with my fridge about the team lunch, and unlike yours, it actually has an agenda.

111 characters. The joke works because the turn lands at the very end: even the fridge runs a tighter meeting than yours, which is both an absurd escalation and a complaint every office worker recognises — the meeting with no agenda. It stays well clear of the stock excuses the judge punishes (no wifi, no cat, no dentist) and reads cleanly in a single pass, so the laugh arrives without needing any explanation.

## How it works

`main.ts` is a deterministic entry picker, written by hand in this session:

- It holds 20 hand-written candidate lines, each written for this bounty only (every one is an excuse for skipping a pointless meeting, and none uses the stock wifi/cat/dentist excuses).
- It scores each one against the judge's published criteria, in the judge's own order: on brief, lands the joke, true to office life, tight, fresh.
- It picks the highest score (ties break on the judge's criteria in order, then on the shorter line), validates the gate (single line, 1–200 characters, not only whitespace), writes the winner to `$MAKEFUN_OUTPUT_DIR/entry.txt` (fallback `/output/entry.txt`), reads it back and verifies the bytes match.

Node 22, standard library only. No network, no randomness, no secrets. The same input always picks the same line.

## Run it

```sh
node main.ts
```

To write the entry somewhere else:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```
