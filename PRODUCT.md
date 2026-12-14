# yuga.party

## Purpose

Vogon Universe is a toy computer for a five-year-old who likes rockets, construction and absurd space adventures.
Use pictures and physical controls so play never depends on reading.
Visitors can play right away without an account. Keep the previous game's local saves intact.

## Desktop

Tap a toy to open it. Home returns to the desktop. The dice chooses another toy.
Keep the brick board and rocket intact during app switches. Reset them on reload.
Close the band and the flight loop when their windows close.
The volume knob and mute key control all five toys.

## Fleet OS

Tap Fleet OS or the Vogon 42 badge to boot the 1978 terminal. The backtick key works on the desktop.
Home and EXIT return to the toys. Escape does the same outside DOS.
The computer's sound controls work throughout.

Use the soft keys to pilot ships, approve projects, read mail, file poetry and move cargo.
The command line also accepts numbered BASIC statements. Never run them as host code.
Keep the simulated disk in local storage under `vogon-fleet-v1`. Leave unreadable disks intact and run in memory.
Store completion times so a ship can finish work while the terminal sleeps.

Open 3D Scope from the bridge. Drag to rotate a ship. Tap a module or use PART to inspect it.
The arrow keys rotate a focused model. Enter steps through the parts.
Use WIRE for hidden lines, SPLIT to separate modules, ZOOM to magnify and FIT to reset the camera.
TEST runs a three-second engine trial at the dock. Outside the shell, GO opens the flight camera.
The chart and camera use the same departure and arrival times. Keep camera settings off the saved disk.

## Shell

Press F9, tap Shell or type SHELL. F9 returns to the bridge. EXIT returns to the desktop.
Keep orders in the transcript. GO and BUILD work in the background. SCOPE opens the 3D viewer.
Use Tab for completion and arrow keys for history. Ctrl-C cancels input. Ctrl-L clears the screen.
Pipe text through FIND or SORT. Use > to write a RAM file and >> to append.
The Disk viewer shares those files. Keep the 16 RAM files, command history and scrollback in this tab until reload.
Only accept simulated commands. Keep the host filesystem and shell inaccessible.

## Flight tapes

Use Tapes or F10 to open the reader. Play starts the Tea Run demo.
Erase clears the loaded tape. Tap planets and action keys to append cards. Tap a card to remove it.
The reader locks the tape and remembers the pilot at launch. Hold pauses before the next card.
Stop, Home and reboot cancel future cards. Flights and construction already started still finish.

Use `TAPE 3 SCAN BUILD 5 RADIO` to replace a tape or `PUNCH POEM` to append a card.
Use `SAVE TOUR.TAP` and `PLAY TOUR.TAP` for the tab’s RAM disk. A tape holds up to 12 cards.
SCAN records a stamp on the fleet disk. PASS shows the passport. Tap a stamp to hear its station.

## VCF-8

Open CPU in Tapes or type MON. The Rust interpreter runs inside an isolated Wasm instance.
The browser drives the clock and handles display, sound and dispatch. The module imports no host functions.
Use STEP to run one instruction. EXEC starts the clock. HALT stops it. REG shows the registers.
Numbers use hexadecimal. OPCODES lists the instruction set. PEEK and POKE move the monitor's memory view.

Address 0200 holds assembled code. Address 0400 holds the punch tape. The pixel demo uses frames at 1000–1FFF.
The 64 × 32 screen starts at 8000. Each byte holds eight pixels, most significant bit first.
Port 01 prints a character. Port 02 plays a station. Port 03 sends a card. Port 04 yields a frame.
Try `ASM LDI 41; OUT 01; HLT`, then STEP twice. The teletype prints A.

## DOS PC

Tap DOS on the bridge or type `DOS` in the shell. The PC runs DOSBox in a browser worker.
Use the hardware keyboard or tap Keys. Try `VER`, `DIR`, `SHIPS` or `TYPE TEA.SYS`.
The guest takes a snapshot of the fleet's system files at boot. It cannot mount host drives.
DOSBox provides the DOS prompt and executes real x86 programs. We ship no Microsoft system files.

Run `ROCKET` for Star Courier. Steer with the arrows. Space boosts. Escape lands and updates C:\FLIGHT.LOG.
Tap Send Log to copy the result to fleet RAM. Each landing replaces the previous result on C:.
For a letter, try `ECHO TEA PLEASE > POST.TXT` and tap Send Post.txt.
Both controls copy up to 4 KiB of ASCII text. Each copy takes a free name.
Exit DOS returns to the last fleet screen. Read the copy with `TYPE POST.TXT` or `TYPE FLIGHT.LOG`.

Closing the PC discards C: and its worker. Fleet RAM lasts until reload.
Use the case controls to leave for the desktop or switch toys.
The DOS guest runs silently. See [the PC credits](pc/vendor/NOTICE.txt) for source and license details.

## Platform

Web. Use the existing static HTML, CSS and JavaScript stack.
Support touch, mouse and keyboard. Keep the site usable with sound muted.

## Story

Supernova Yuga and Lulu travel through Chicago, Greeley and Kōfu in a musical bedtime dream.
Blend short English lines with spoken Japanese for a young child and a grown-up reading together.
End under the Milky Way with “おやすみ、Universe。 またあしたね。”

## Assets

The desktop uses original ImageGen toy sheets, lettering and a space backdrop.
The fleet uses original procedural meshes and a local software renderer. No external model assets are required.
Rocket parts align across all three pilots. Keep the edges transparent.
The six original WebP paintings come from ImageGen. Each scene uses the cover as its character reference.
Keep private family descriptions out of file metadata. Use original cartoon astronauts for the white blood cells.
Chewy, Nunito and VT323 come from Google Fonts. Their licenses live alongside the font files.
