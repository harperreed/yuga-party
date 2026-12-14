// ABOUTME: Execute the VCF-8 instruction set against 64 KiB of private memory.
// ABOUTME: Yield on device writes, faults and a bounded instruction budget.
#[cfg(test)]
mod tests;

struct Cpu {
    ram: [u8; 65536],
    pc: u16,
    a: u8,
    x: u8,
    ticks: u32,
}

impl Cpu {
    const fn new() -> Self {
        Self {
            ram: [0; 65536],
            pc: 0x200,
            a: 0,
            x: 0,
            ticks: 0,
        }
    }

    fn byte(&mut self) -> u8 {
        let value = self.ram[self.pc as usize];
        self.pc = self.pc.wrapping_add(1);
        value
    }

    fn word(&mut self) -> u16 {
        u16::from_le_bytes([self.byte(), self.byte()])
    }

    // Return 0 on budget, 1 on halt, 2 on fault. Port writes encode (port+1, A).
    fn run(&mut self, budget: u32) -> u32 {
        for _ in 0..budget.min(4096) {
            self.ticks = self.ticks.wrapping_add(1);
            match self.byte() {
                0 => return 1,
                1 => self.a = self.byte(),
                2 => self.x = self.byte(),
                3 => self.a = self.a.wrapping_add(self.byte()),
                4 => self.a ^= self.byte(),
                5 => self.x = self.x.wrapping_add(1),
                6 => self.a = self.a.wrapping_sub(1),
                op @ (7 | 8 | 9 | 14) => {
                    let base = self.word();
                    let addr = if op == 9 || op == 14 {
                        base.wrapping_add(self.x as u16)
                    } else {
                        base
                    };
                    if op == 7 || op == 9 {
                        self.ram[addr as usize] = self.a;
                    } else {
                        self.a = self.ram[addr as usize];
                    }
                }
                op @ (10 | 11 | 16) => {
                    let target = self.word();
                    if op == 10 || (op == 11 && self.a != 0) || (op == 16 && self.x != 0) {
                        self.pc = target;
                    }
                }
                12 => return ((1 + self.byte() as u32) << 8) | self.a as u32,
                13 => self.a = self.x,
                15 => self.a &= self.byte(),
                17 => self.a = self.a.rotate_left(1),
                _ => {
                    self.pc = self.pc.wrapping_sub(1);
                    return 2;
                }
            }
        }
        0
    }
}

#[cfg(target_arch = "wasm32")]
mod device {
    use super::Cpu;
    use std::cell::RefCell;

    thread_local! {static MACHINE:RefCell<Cpu>=const {RefCell::new(Cpu::new())};}

    #[no_mangle]
    pub extern "C" fn start(address: u32) {
        MACHINE.with_borrow_mut(|cpu| {
            cpu.pc = address as u16;
            cpu.a = 0;
            cpu.x = 0;
            cpu.ticks = 0;
        });
    }

    #[no_mangle]
    pub extern "C" fn poke(address: u32, value: u32) {
        MACHINE.with_borrow_mut(|cpu| cpu.ram[address as u16 as usize] = value as u8);
    }

    #[no_mangle]
    pub extern "C" fn peek(address: u32) -> u8 {
        // WebAssembly passes full 32-bit arguments even on a 16-bit address bus.
        MACHINE.with_borrow(|cpu| cpu.ram[address as u16 as usize])
    }

    #[no_mangle]
    pub extern "C" fn register(index: u32) -> u32 {
        MACHINE.with_borrow(|cpu| match index {
            0 => cpu.pc as u32,
            1 => cpu.a as u32,
            2 => cpu.x as u32,
            _ => cpu.ticks,
        })
    }

    #[no_mangle]
    pub extern "C" fn run(budget: u32) -> u32 {
        MACHINE.with_borrow_mut(|cpu| cpu.run(budget))
    }
}
