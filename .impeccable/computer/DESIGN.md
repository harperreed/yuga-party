---
name: Vogon Universe
description: A toy computer with a starry desktop
colors:
  home: "#69c9de"
  surprise: "#ffc33d"
  power: "#ff6446"
  sky: "#100f45"
  label: "#fff9e2"
  legend: "#363433"
  focus: "#27d9ff"
typography:
  body:
    fontFamily: "Nunito, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.2
  label:
    fontFamily: "Nunito, sans-serif"
    fontSize: "clamp(18px, 3.3cqmin, 36px)"
    fontWeight: 800
  headline:
    fontFamily: "Nunito, sans-serif"
    fontSize: "clamp(19px, 3.7cqmin, 32px)"
    fontWeight: 800
  action:
    fontFamily: "Chewy, sans-serif"
    fontSize: "clamp(20px, 5cqmin, 40px)"
rounded:
  picture: "16px"
  action: "18px"
  round: "50%"
spacing:
  action: "8px"
  status: "10px"
  keys: "1.3vw"
components:
  key-home:
    backgroundColor: "{colors.home}"
    textColor: "{colors.legend}"
  key-surprise:
    backgroundColor: "{colors.surprise}"
    textColor: "{colors.legend}"
  key-power:
    backgroundColor: "{colors.power}"
    textColor: "{colors.legend}"
    rounded: "{rounded.round}"
  launch:
    rounded: "{rounded.action}"
    padding: "0.5em 1em"
    typography: "{typography.action}"
  bubble:
    rounded: "{rounded.round}"
---

# Design System: Vogon Universe

## Overview

**Creative North Star: "A toy spaceship computer"**

A cream case frames a violet sky. Each toy has a picture and a short name.

Toys fill the glass. The keys stay within reach below it.

**Key Characteristics:**
- Recessed glass
- Matte toy pictures
- Raised keys

## Colors

Use blue for Home, yellow for Surprise and red for power.
Put a purple radio beside the speaker. Show yellow while connecting, green waves on air and a red slash on failure.
Set warm white labels against the sky. Mark keyboard focus with cyan.

**The Home Rule.** Keep the blue Home key visible while a toy is open.

## Typography

Use Nunito for labels and window titles. Use Chewy for launch actions.
Keep the desktop title in its illustrated lettering.

## Layout

Put six toys on the first page, four on the second and six on the third.
Use up to three columns on wide screens and two on tall screens.
Put the title above the toys and the page keys below. On short landscape screens, put both on the left.
Mark the current page with a yellow dot. Keep both dots and arrows tappable.
At widths up to 720px, hide the badge and speaker vents to keep the keys accessible.

## Elevation & Depth

Use inset shading around the glass. Light the key tops and shade their lower edges.
Pressing a key lowers it by 2px.

## Shapes

Round the key corners to 22% of their height. Keep power and volume circular.

## Components

Center each toy's name in its window bar. Put the blue Home symbol at the left.
Keep the picture controls within reach. Give each station a matching friend on the flight deck.
Use the same rendered destinations on the dark map and in the windshield.
Keep Star Wings shots gold and incoming bubbles pink. Separate the pause key from the flight area.
Use the OS name for update checks. Show the yellow Reload key in the same spot only when ready.
Show the three sky keys before takeoff. Mark locked skies with a padlock and hide the keys in flight.
Keep the paper's shape when the screen turns. Mark the selected color and tool with a white ring.
Pair a full-colour illustration with a bright diagram on the Guide’s dark grid. Use amber titles.
Underline linked words. Show three related pictures so a child can explore before reading.
Show active singers on yellow platforms. Lift the selected brick and outline it in white.
Give each string a fixed star outline above a raised key. Make the whole lane tappable.
Show which finger to use on a left palm. Match its colour to the fingerboard and the key.
Give the car a chase camera. Keep Go green and Stop red. Put the brick picture on a roadside sign.
Keep the ball near the middle of Cosmic Roll. Point the yellow compass towards a reachable prize.
Pull back gradually as the ball grows. Blend the sky and ground while keeping nearby prizes in place.
Roll the face, antennae and markings with the prizes. Keep the light and ground shadow steady.
Let players tap the scene to steer. Keep the arrows available and light the active direction.
In Bubble Bay, keep the whale centered above the sandy floor and show eight critter silhouettes in a translucent top tray.
Require a two-step picture confirmation before resetting discovered bay friends.
In Rocket Lab, frame the wooden ship against an animated twilight launch pad with the four destination planet badges at top, perk pills below the ship and a Surprise Rocket dice key beside Blast off.
Keep the turbo boost key at bottom-left and the land key at bottom-right during flight, and let players tap the sky for fireworks after landing.
Show Sky Tower from above at an angle. Let the child turn it without dropping a floor.
Shift the camera with altitude. Leave the roof in reach and the drop key in place.
When exploring, keep rooms large and outline the visited floor. Show the whole stack beside the lift.
Hide the building tools until the child returns to the roof with Build.
Outline the chosen brick in white. Show a bubble level and point toward the safe side before a fall.
Keep Tiny Town lots square. Use picture keys and show traffic on connected roads and rails.
Mark the current 8 by 10 lots with a gold outline on the city map. Map taps only move the view.
In map mode, put zoom, the blue target and the other layer's picture above the map.
Keep pins apart. A pinch or drag stays in the map until the next tap.
Start a pinch on the building board at the same scale, with toy buildings.
Once one finger starts a stroke, keep painting until that finger lifts.
Keep blue water visible under bridges. Pair the Undo and Redo arrows and leave a gap before the bin.
If the town cannot save, put a small warning below the resident count.
Match the child's wish to a picture key. Mark open lots with gold plus signs.
Keep the population visible. Light the windows when the sky turns dark.
Show the goal on locked landmarks and a star on earned ones. Keep the building tools free.
Keep the three friends on the flight deck. Use the gold planet key for the illustrated map.
Honor reduced motion by keeping those cues without bouncing the toys.
Keep the kart above the steering keys. Pair the position with a trophy and the lap with a checkered flag.
Show the kart picture while drivers load. Offer a replay arrow if loading fails.
Use warm skies for the first lap and blue for the second. Keep the road and controls in place.
In Star Sums, keep the numbers upright as the rocks turn. Mark the lane the pilot aims at.
Tapping a rock flies the pilot into its lane before firing. Keep manual steering and Zap available.
Wait for a flight control before the first wave descends. Keep the steering keys on either side of Zap.
In Letter Patrol, show a picture and let the owl name it with a local English voice when available.
Keep the answer hidden until a hit or a hint. Let players type or tap the incoming comets.
In Spell, fill one blank per hit. In Read, match a whole word to the picture.
In Sand Lab, keep the drawing area above the tools. Lift the selected material and outline it in white.
Let players draw while paused and undo Clear until the next stroke.
Start with Tilt off. Request motion only on a tap and release it on exit. A and D tilt from the keyboard.

## Constructor Fleet terminal

Keep the case and hardware keys in place when Fleet OS takes over the glass.
Use VT323, square controls, fine scan lines and monochrome vector plots.
Set the phosphor to green by default. Let the operator switch to amber.
Keep the program keys and status line visible while the work area scrolls.
Use two rows of four soft keys on phones. Hide the desktop clock on very narrow screens.
Use the same shaded model on the bridge and in the inspection scope.
Start with an empty bay. Show only fitted parts on the bridge, in the scope and in orbit.
Offer three silhouettes per part. Keep the weld count when changing shapes. Lock each choice on Fit.
Show the chosen ship on the bridge, in the scope and in orbit.
Light the current part in inverse video. Keep Weld, Fit and Launch beneath the hull.
After launch, put the GO key there. Use one star shape for rewards, the balance and prices.
Light affordable upgrades in inverse video. Keep the controls in reach as scores grow.
When Auto runs, light the cup and show a short plume. Keep the plume still under reduced motion.
Match the three Crew ID stamps to Boost, Auto and the star counter. Light a gold heart when all three fill.
On boarding, switch the case to brass and the glass to deep blue with cyan and ivory keys.
Keep the running-shoe hull white under both phosphors. Hide the gold box inside until the pilot splits the ship.
Keep the controls in place. Replace the heart with a soda and show one bubble per double jump.
After six souvenirs, show the jump count above six worlds. Move the star balance beside the progress bar.
Underline the next planet. Light each stop through the last jump.
Light the hull with the active phosphor. Trace visible seams in wire mode.
Keep the selected module bright and dim its neighbours. Zoom toward the selected part.
When the operator requests reduced motion, stop idle rotation and show the separated parts immediately.
Give DOS one shell key and one shortcut, F9. Return focus to that key after EXIT.
Reserve the command prompt for DOS. Label the separate editors for BASIC, tape instructions and CPU operations.
In Tapes, show the rocket beside its planet. Use the same six globe drawings for controls and passport stamps.
Mark the active card with inverse video. Show the four device bits as punched holes.
Keep the machine monitor legible with the clock stopped. Show registers, instructions and memory alongside the pixel display.
Keep the fleet controls in phosphor around the DOS guest's color VGA display.
Use 40 columns for the prompt. Move the keypad below the display on phones.
Use a separate Exit DOS key. Leave Escape to the guest, even after a tap on Mute.
Open Disks over the paused guest. Use six built-in floppies with distinct pixel drawings.
Give published games yellow floppies with short initials. Let rows grow for long labels and scroll the shelf.
Keep the selected tab in inverse video. Put Import and Saves beside Games.
Launch a floppy from Games with one tap. Keep the save reminder visible beside Setup.
Show program, speed and input for Setup, imports and saves. Label the idle PC process SHELL.
In games, keep the directional pad separate from the on-screen keyboard.

## Do's and Don'ts

- Do give each picture button a readable name.
- Don't rely on sound alone to show which toys are active.
