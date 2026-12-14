; ABOUTME: Fly a star courier in VGA mode 13h and log its cargo to a DOS file.
; ABOUTME: The PC calls ROCKET /I at boot to install a 40-column shift bulletin.
bits 16
org 100h
    cld
    cmp byte [80h],0
    je fly
    mov ax,1
    int 10h
    mov ax,0b00h
    xor bx,bx
    int 10h

; Write a colored line at a fixed row and column.
%macro line 4
    mov ax,1301h
    mov bx,%3
    mov dx,(%1 << 8) + %2
    mov bp,%4
    mov cx,%4.end - %4
    int 10h
%endmacro
    line 1,1,1fh,mast
    line 3,2,0bh,ship1
    line 4,2,0fh,ship2
    line 5,2,0fh,ship3
    line 6,2,0eh,ship4
    line 8,1,30h,shift
    line 10,2,0eh,courier
    line 12,2,0bh,ships
    line 13,2,0bh,dir
    line 14,2,0bh,note
    line 16,1,1fh,foot
    mov dx,1200h
    xor bh,bh
    mov ah,2
    int 10h
    ret

mast db '  V O G O N    /    PC-486     REV 42 '
.end:
ship1 db '    /\         *    SYSTEM ONLINE'
.end:
ship2 db '   /()\   .         640K BASE RAM'
.end:
ship3 db '  /|__|\       .    16 MB / SVGA'
.end:
ship4 db '   ^""^             C:    TEMP DISK'
.end:
shift db '  CONSTRUCTOR FLEET  //  NIGHT SHIFT  '
.end:
courier db 'ROCKET    Fly the star courier'
.end:
ships db 'SHIPS     Read the fleet register'
.end:
dir db 'DISKS     Tap for games and BASIC'
.end:
note db 'TYPE TEA.SYS    Inspect kettle'
.end:
foot db '  To send mail, ECHO HI > POST.TXT    '
.end:

fly:
    mov ax,13h
    int 10h
    mov ax,1012h
    xor bx,bx
    mov cx,(palette.end-palette)/3
    mov dx,palette
    int 10h
    mov ax,cs
    add ax,1000h
    mov es,ax
    mov di,stars
    mov cx,110
.seed:
    call random
    mov ax,[seed]
    mov [di],ax
    add di,2
    loop .seed

frame:
    mov ah,1
    int 16h
    jz .paint
    xor ah,ah
    int 16h
    cmp al,27
    je land
    cmp al,32
    jne .steer
    mov byte [warp],28
.steer:
    cmp ah,4bh
    jne .right
    cmp word [x],18
    jb .paint
    sub word [x],16
.right:
    cmp ah,4dh
    jne .paint
    cmp word [x],270
    ja .paint
    add word [x],16
.paint:
    ; The guest owns a second 64K segment. Copy only complete frames to VGA.
    xor di,di
    mov ax,1010h
    mov cx,32000
    rep stosw
    mov bx,stars
    mov cx,110
.stars:
    mov di,[bx]
    mov ax,cx
    and ax,3
    add al,17
    mov [es:di],al
    sub al,16
    imul ax,320
    cmp byte [warp],0
    je .scroll
    shl ax,2
    mov byte [es:di+320],20
    mov byte [es:di+640],19
.scroll:
    add [bx],ax
    add bx,2
    loop .stars

    ; Draw the planet in bands. The diagonal ring crosses the near hemisphere.
    mov si,radius
    mov di,320*22+247
    xor bx,bx
.disc:
    movzx cx,byte [si]
    sub di,cx
    push di
    mov al,[bands+bx]
    shl cx,1
    rep stosb
    pop di
    movzx cx,byte [si]
    add di,cx
    add di,320
    inc si
    inc bx
    cmp bx,radius.end-radius
    jb .disc
    mov di,320*69+177
    mov cx,35
.ring:
    mov dword [es:di],0e0e0e0eh
    mov dword [es:di+320],06060606h
    sub di,316
    loop .ring

    mov di,[y]
    imul di,320
    add di,[target]
    mov si,star
    mov cx,9
    mov dx,9
    call sprite
    mov di,320*138
    add di,[x]
    mov si,rocket
    mov cx,15
    mov dx,23
    call sprite
    mov di,320*184+11
    add di,[x]
    mov cx,4
    test byte [last],1
    jz .thrust
    add cx,2
.thrust:
    mov dword [es:di],0e0f0f0eh
    mov dword [es:di+4],040c0c0eh
    add di,320
    loop .thrust
    push es
    push ds
    push es
    pop ds
    mov ax,0a000h
    mov es,ax
    xor si,si
    xor di,di
    mov cx,16000
    rep movsd
    pop ds
    push ds
    pop es
    line 1,1,15,hud
    pop es

    ; Step at the BIOS clock rate regardless of host speed.
.wait:
    xor ah,ah
    int 1ah
    cmp dx,[last]
    je .wait
    mov [last],dx
    add word [y],3
    cmp byte [warp],0
    je .collision
    dec byte [warp]
    add word [y],4
.collision:
    cmp word [y],124
    jb frame
    cmp word [y],172
    ja .next
    mov ax,[x]
    sub ax,[target]
    add ax,23
    cmp ax,36
    ja frame
    cmp word [score],'99'
    je .next
    inc byte [score+1]
    cmp byte [score+1],':'
    jb .next
    mov byte [score+1],'0'
    inc byte [score]
.next:
    mov word [y],0
    call random
    mov [target],dx
    jmp frame

random:
    imul ax,[seed],25173
    add ax,13849
    mov [seed],ax
    xor dx,dx
    mov bp,299
    div bp
    ret

; SI points to a sprite. CX and DX hold its width and height. Zero pixels are transparent.
sprite:
.row:
    push cx
    push di
.pixel:
    lodsb
    test al,al
    jz .skip
    mov ah,al
    mov [es:di],ax
    mov [es:di+320],ax
.skip:
    add di,2
    loop .pixel
    pop di
    add di,640
    pop cx
    dec dx
    jnz .row
    ret

land:
    mov ax,1
    int 10h
    mov ah,3ch
    xor cx,cx
    mov dx,path
    int 21h
    jc .error
    mov bx,ax
    mov ah,40h
    mov cx,hud.end-hud
    mov dx,hud
    int 21h
    jc .closeError
    cmp ax,hud.end-hud
    jne .closeError
    mov ah,3eh
    int 21h
    jc .error
    mov dx,success
    jmp .print
.closeError:
    mov ah,3eh
    int 21h
.error:
    mov dx,failure
.print:
    mov ah,9
    int 21h
    mov ax,4c00h
    int 21h

path db 'FLIGHT.LOG',0
success db 13,10,'Flight logged. Tap SEND LOG for A:',13,10,'$'
failure db 'Cannot write FLIGHT.LOG',13,10,'$'
hud db 'STAR COURIER   /   STARS  '
score db '00'
.end:
hud.end equ $
seed dw 42
last dw 0
warp db 0
x dw 144
y dw 0
target dw 151
palette db 0,0,0, 10,9,26, 6,40,47, 12,59,63, 51,8,20, 44,14,40, 63,30,15, 40,44,54
        db 17,18,36, 14,20,55, 11,53,32, 33,63,62, 63,13,18, 63,22,44, 63,52,5, 63,63,60
        db 3,2,12, 9,10,27, 15,22,40, 29,36,52, 44,51,63
.end:
radius db 7,11,14,16,18,20,21,22,23,24,25,26,27,27,28,28,29,29,30,30,30,31,31,31,31,32,32,32,32,32,32,32
       db 32,32,32,32,32,32,32,31,31,31,31,30,30,30,29,29,28,28,27,27,26,25,24,23,22,21,20,18,16,14,11,7
.end:
bands times 8 db 14
      times 7 db 6
      times 2 db 14
      times 9 db 6
      times 12 db 12
      times 4 db 6
      times 10 db 4
      times 12 db 5
star db 0,0,0,0,14,0,0,0,0
     db 0,0,0,14,15,14,0,0,0
     db 0,0,0,14,15,14,0,0,0
     db 14,14,14,15,15,15,14,14,14
     db 0,14,15,15,15,15,15,14,0
     db 0,0,14,15,15,15,14,0,0
     db 0,0,14,14,14,14,14,0,0
     db 0,14,14,0,0,0,14,14,0
     db 0,14,0,0,0,0,0,14,0
rocket:
    db 0,0,0,0,0,0,0,14,0,0,0,0,0,0,0
    db 0,0,0,0,0,0,12,14,4,0,0,0,0,0,0
    db 0,0,0,0,0,0,12,12,4,0,0,0,0,0,0
    db 0,0,0,0,0,12,15,12,12,4,0,0,0,0,0
    db 0,0,0,0,0,12,12,12,12,4,0,0,0,0,0
    db 0,0,0,0,15,15,15,15,7,7,8,0,0,0,0
    db 0,0,0,0,15,15,15,15,15,7,8,0,0,0,0
    db 0,0,0,15,15,15,8,8,8,7,7,8,0,0,0
    db 0,0,0,15,15,8,11,3,2,8,7,8,0,0,0
    db 0,0,0,15,15,8,3,2,9,8,7,8,0,0,0
    db 0,0,0,15,15,8,2,9,9,8,7,8,0,0,0
    db 0,0,0,15,15,15,8,8,8,7,7,8,0,0,0
    db 0,0,0,15,15,15,15,15,15,7,7,8,0,0,0
    db 0,0,12,15,15,15,15,15,15,7,7,8,4,0,0
    db 0,12,12,2,3,3,3,3,3,2,2,9,4,4,0
    db 0,12,4,15,15,15,15,15,15,7,7,8,12,4,0
    db 12,12,4,15,15,15,15,15,15,7,7,8,12,4,4
    db 12,12,4,0,15,15,15,15,7,7,8,0,12,4,4
    db 12,4,0,0,4,12,12,12,12,12,4,0,0,4,4
    db 4,0,0,0,0,8,7,7,7,8,0,0,0,0,4
    db 0,0,0,0,8,7,7,8,7,7,8,0,0,0,0
    db 0,0,0,0,4,12,6,14,6,12,4,0,0,0,0
    db 0,0,0,0,0,6,14,15,14,6,0,0,0,0,0
stars times 110 dw 0
