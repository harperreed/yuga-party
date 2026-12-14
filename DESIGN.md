---
name: yuga.party
description: A bilingual musical picture book
colors:
  gold: "#ffcf55"
  paper: "#fff3d1"
  sky: "#081333"
  ink: "#091633"
  aqua: "#abfff5"
  panel: "#091536e6"
typography:
  display:
    fontFamily: "Chewy, sans-serif"
    fontSize: "8.1vw"
    fontWeight: 400
    lineHeight: 0.96
  headline:
    fontFamily: "Chewy, sans-serif"
    fontSize: "clamp(44px, 5vw, 100px)"
    fontWeight: 400
    lineHeight: 0.96
  body:
    fontFamily: "Nunito, 'Hiragino Maru Gothic ProN', sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.45
rounded:
  pill: "99px"
  circle: "50%"
spacing:
  beat: "4px"
  compact: "8px"
  group: "12px"
  inset: "18px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
  button-sound:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.aqua}"
    rounded: "{rounded.pill}"
  note:
    rounded: "{rounded.circle}"
    textColor: "{colors.ink}"
---

# Design System: yuga.party

## Overview

**Creative North Star: "A picture book under the stars"**

Give each painting a full spread. Set short lines of English and Japanese against the quiet sky.

Let readers play along. Every instrument answers with a written sound, even with audio off.

**Key Characteristics:**
- Gold page turns
- Four-point stars
- Lettered beats

## Colors

Use warm paper for narration and gold for headings, forward actions and the current page.
Use aqua to invite a tap on an instrument.

**The Sound Rule.** Pair each sound with a visible response.

## Typography

Use Chewy for the angled cover and short page titles.
Set narration in Nunito with a rounded Japanese fallback.
Scale story text from 18px to 36px on wide screens.

## Layout

Place story text in a 35% column with a 6vw left inset.
At 800px or narrower, or an aspect ratio of 6:5 or less, move the painting above the words.
Center the column at 89% width up to 510px.

## Elevation & Depth

Give forward actions a warm bottom edge and a soft shadow.
Leave narration directly on the painting.

## Shapes

Round the buttons fully. Use stars for page positions and circles for beats.

## Components

Give primary buttons at least 52px of height. Outline keyboard focus in white.
Enlarge the current star and lift the playing note.
With reduced motion, keep sound words visible without their rising animation.

## Do's and Don'ts

- Do keep the story clear of the busy half of each painting.
- Don't rely on color alone to identify a note.
