# Operating Systems — Processes, Memory & Synchronization

## 1. Processes vs Threads
- A **process** is an executing program instance with its own isolated virtual address space, file descriptors, and OS metadata (Process Control Block).
- A **thread** is the smallest unit of CPU scheduling inside a process. Threads within the same process share code, heap, and open files, while keeping separate stacks and CPU registers.
- **Context Switching:** Saving one process/thread's state and restoring another's; switching between threads of the same process is cheaper than switching between different processes because page tables stay intact.

## 2. CPU Scheduling Algorithms
- **FCFS (First-Come, First-Served):** Simple FIFO queue; vulnerable to the convoy effect when long jobs block short ones.
- **SJF (Shortest Job First):** Optimal average waiting time, though exact burst times are difficult to predict and starvation can occur.
- **Round Robin (RR):** Preemptive time-quantum scheduling ideal for interactive systems; balances responsiveness against context-switch overhead.
- **Priority Scheduling:** Runs highest-priority tasks first; aging prevents starvation of low-priority jobs.

## 3. Synchronization & Deadlocks
When concurrent threads update shared state without coordination, **race conditions** occur. Tools include **mutexes**, **semaphores**, and **monitors**.
A **deadlock** occurs only when all four Coffman conditions hold simultaneously:
1. Mutual Exclusion
2. Hold and Wait
3. No Preemption
4. Circular Wait

Breaking any single condition prevents deadlock (e.g., imposing a global lock acquisition ordering breaks Circular Wait).

## 4. Virtual Memory & Paging
Virtual memory decouples process addresses from physical RAM frames using **page tables** accelerated by the **TLB (Translation Lookaside Buffer)**.
- When a referenced page is not in RAM, the CPU triggers a **page fault** and the OS loads it from backing storage.
- **Page Replacement Policies:** LRU (Least Recently Used), Clock (Second-Chance), and FIFO (subject to Belady's anomaly).
- **Thrashing:** Severe slowdown caused when active working sets exceed physical RAM and the OS spends most of its time swapping pages.
