10 REM ABOUTME: Call nine moons to the Yuga orbital disco.
20 REM ABOUTME: Change the beat on line 40 to bend the parade.
30 PRINT "   YUGA ORBITAL DISCO  *  MOON ROLL CALL"
40 LET BEAT = 1
50 FOR M = 1 TO 9
60 LET X = INT(8 + 8 * SIN(M * BEAT))
70 PRINT M; SPACE$(X); "(o)"; STRING$(16 - X, "."); "| DJ YUGA"
80 NEXT M
90 PRINT "   ALL MOONS ON THE DANCE FLOOR"
100 END
