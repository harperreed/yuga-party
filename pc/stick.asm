; ABOUTME: Expose the DOSBox mouse as one BIOS joystick for 320x200 games.
; ABOUTME: Run STICK once before the game. Return the mouse to center on release.
bits 16
org 100h
    jmp install

previous dd 0
calibration db 0

joystick:
    pushf
    cmp ah,84h
    jne .chain
    cmp dx,1
    ja .chain
    jb .buttons
    popf
    ; DOS Defender reads a stick once for detection, then samples its range and center.
    cmp byte [cs:calibration],0
    je .live
    dec byte [cs:calibration]
    mov ax,1
    cmp byte [cs:calibration],2
    jae .sample
    mov ax,255
    cmp byte [cs:calibration],1
    je .sample
    mov ax,128
    mov byte [cs:calibration],255
.sample:
    mov bx,ax
    mov cx,ax
    mov dx,ax
    jmp .success
.live:
    mov ax,3
    int 33h
    push dx
    mov ax,cx
    mov cx,320
    call axis
    pop dx
    push ax
    mov ax,dx
    mov cx,100
    call axis
    mov bx,ax
    pop ax
    mov cx,128
    mov dx,128
    jmp .success

.chain:
    popf
    jmp far [cs:previous]

.buttons:
    popf
    cmp byte [cs:calibration],0
    je .liveButtons
    mov ax,0f0h
    cmp byte [cs:calibration],255
    jne .success
    mov byte [cs:calibration],0
    mov al,0e0h
    jmp .success
.liveButtons:
    push bx
    push cx
    push dx
    mov ax,3
    int 33h
    mov al,bl
    and al,3
    shl al,4
    xor al,0f0h
    pop dx
    pop cx
    pop bx
.success:
    push bp
    mov bp,sp
    and byte [bp+6],0feh    ; Clear carry in the caller's saved FLAGS.
    pop bp
    iret

; INT 33h uses 640x200 mouse units even in mode 13h. Text mode rounds to cells.
; Keep both cursor rounding and the driver's reset position inside the dead zone.
axis:
    sub ax,cx
    cmp ax,-4
    jl .scale
    cmp ax,4
    jg .scale
    mov ax,128
    ret
.scale:
    sub cx,8                ; The final text cell starts eight units before the edge.
    mov bx,127
    imul bx
    idiv cx
    add ax,128
    cmp ax,1
    jge .upper
    mov ax,1
.upper:
    cmp ax,255
    jle .done
    mov ax,255
.done:
    ret

install:
    cmp byte [80h],0
    je .hook
    mov byte [calibration],4
.hook:
    mov ax,3515h
    int 21h
    mov [previous],bx
    mov [previous+2],es
    mov es,[2ch]            ; Free the DOS environment before staying resident.
    mov ah,49h
    int 21h
    mov dx,joystick
    mov ax,2515h
    int 21h
    mov dx,(install - $$ + 100h + 15) / 16
    mov ax,3100h
    int 21h
