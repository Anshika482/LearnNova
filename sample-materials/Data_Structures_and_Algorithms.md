# Data Structures & Algorithms — Interview Reference Notes

## 1. Asymptotic Complexity (Big-O)
Big-O characterizes how runtime or memory grows as input size `n` increases:
- `O(1)` Constant — array index access, hash map lookup (average).
- `O(log n)` Logarithmic — binary search, balanced BST/B+ tree lookup.
- `O(n)` Linear — single scan over an array or linked list.
- `O(n log n)` Linearithmic — merge sort, heap sort, typical quicksort.
- `O(n^2)` Quadratic — nested loops comparing all pairs.

## 2. Core Data Structures
- **Arrays & Strings:** Contiguous memory, `O(1)` random access, `O(n)` middle insert/delete.
- **Linked Lists:** Node-based dynamic storage; `O(1)` insert/delete given a pointer, `O(n)` lookup.
- **Stacks (LIFO) & Queues (FIFO):** Power DFS, expression parsing, undo history, BFS, and task schedulers.
- **Hash Tables:** Map keys to buckets via a hash function; handle collisions via chaining or open addressing. Average `O(1)` insert/lookup/delete.
- **Heaps (Priority Queues):** Complete binary tree maintaining min/max at root; `O(log n)` push/pop, `O(1)` peek.

## 3. Trees & Graphs
- **Binary Search Tree (BST):** Left subtree `< node <` right subtree. Balanced trees (AVL, Red-Black) guarantee `O(log n)` operations.
- **Traversals:** In-order (sorted for BST), Pre-order, Post-order, and Level-order (BFS).
- **Graph BFS vs DFS:** BFS uses a queue and finds shortest paths in unweighted graphs; DFS uses recursion/stack for topological sort, cycle detection, and connected components.
- **Dijkstra's Algorithm:** Finds shortest paths in graphs with **non-negative** edge weights using a min-heap in `O((V + E) log V)`.

## 4. Sorting & Algorithmic Patterns
- **Merge Sort:** Stable divide-and-conquer sort, guaranteed `O(n log n)` time, `O(n)` extra space.
- **Quick Sort:** In-place divide-and-conquer, `O(n log n)` average time, `O(n^2)` worst case with poor pivot choice.
- **Two Pointers / Sliding Window:** Reduces subarray/pair scans from `O(n^2)` to `O(n)`.
- **Dynamic Programming (DP):** Solves problems with overlapping subproblems and optimal substructure via memoization (top-down) or tabulation (bottom-up).
