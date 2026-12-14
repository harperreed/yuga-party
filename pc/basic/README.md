# Yuga Orbital Disco

At the DOS prompt, run `BWBASIC YUGA.BAS` to call nine moons to the dance floor.

To make a remix, run `BWBASIC`. Enter these lines at the `bwBASIC:` prompt.

```basic
LOAD "YUGA.BAS"
LIST
40 LET BEAT = 5
RUN
SAVE "MIX.BAS"
SYSTEM
```

The line number replaces the original beat. Try `BWBASIC MIX.BAS` to play your version from DOS.
The PC clears its working disk when you eject it.

## Interpreter and source

Bywater BASIC 3.30 comes from the [FreeDOS 1.4 package](https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/devel/bwbasic.zip).
Ted A. Campbell wrote the interpreter. Contributors include Jon B. Volkoff, Paul Edwards, Howard Wulf and Ken Martin.
FreeDOS distributes it under the [GNU General Public License, version 2](COPYING), without warranty.

The [original FreeDOS archive](bwbasic.zip) includes the corresponding source in `SOURCE/bwbasic/SOURCES.ZIP`.
That inner archive includes `INSTALL`, `makefile.wcl386` for Open Watcom, and the command reference in `DOCS/BYWATER.txt`.
The package SHA-256 is `45a37e14e06d5dd2972a5799519148c119c1562523160b8a44c507f7fe6e2318`.

Both executables come unchanged from `DEVEL/BWBASIC/`.
The package's `DOS4GW.DOC` identifies `DOS4GW.EXE` as the public domain CauseWay 3.49 stub, renamed from `CWSTUB.EXE`.
Keep both executables beside the original [Yuga example](yuga.bas) on the DOS drive.
