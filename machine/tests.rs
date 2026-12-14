// ABOUTME: Exercise instruction boundaries and device events on the native CPU.
// ABOUTME: Use the same core that produces the browser's Wasm module.
use super::*;

#[test]
fn ports_yield_and_resume() {
    let mut cpu = Cpu::new();
    cpu.ram[512..519].copy_from_slice(&[1, 3, 12, 3, 12, 1, 0]);
    assert_eq!(cpu.run(64), 0x403);
    assert_eq!(cpu.pc, 516);
    assert_eq!(cpu.run(1), 0x203);
    assert_eq!(cpu.run(1), 1);
    assert_eq!(cpu.ticks, 4);
}

#[test]
fn branch_budget_and_fault() {
    let mut cpu = Cpu::new();
    cpu.ram[512..515].copy_from_slice(&[10, 0, 2]);
    assert_eq!(cpu.run(100), 0);
    assert_eq!(cpu.ticks, 100);
    cpu.ram[512] = 255;
    assert_eq!(cpu.run(1), 2);
    assert_eq!(cpu.pc, 512);
}

#[test]
fn wraps_bytes_addresses_and_index() {
    let mut cpu = Cpu::new();
    cpu.ram[512..523].copy_from_slice(&[1, 255, 3, 2, 2, 1, 9, 255, 255, 5, 0]);
    assert_eq!(cpu.run(20), 1);
    assert_eq!(cpu.ram[0], 1);
    assert_eq!(cpu.x, 2);
    cpu.pc = 65535;
    cpu.ram[65535] = 1;
    cpu.run(1);
    assert_eq!((cpu.pc, cpu.a), (1, 1));
}

#[test]
fn indexed_video_loop() {
    let mut cpu = Cpu::new();
    cpu.ram[512..521].copy_from_slice(&[13, 9, 0, 128, 5, 16, 0, 2, 0]);
    assert_eq!(cpu.run(1200), 1);
    assert_eq!(cpu.ram[0x80eb], 0xeb);
}
