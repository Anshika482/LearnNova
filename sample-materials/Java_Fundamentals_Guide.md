# Java Programming — Complete Fundamentals Guide

## 1. JVM, JRE & JDK Architecture
Java compiles `.java` source files into platform-independent **bytecode** (`.class`) executed by the **Java Virtual Machine (JVM)**.
- **JDK (Java Development Kit):** Includes the compiler (`javac`), debugger, and JRE for development.
- **JRE (Java Runtime Environment):** Provides the JVM plus core standard libraries required to execute Java programs.
- **Class Loader & Garbage Collector:** Dynamically loads classes and automatically reclaims unreachable objects allocated on the heap.

## 2. Variables and Data Types
Java is a strongly typed, statically checked language.
- **Primitive Types (8):** `byte`, `short`, `int`, `long`, `float`, `double`, `boolean`, and `char` store raw values directly.
- **Reference Types:** Classes, interfaces, records, and arrays store references pointing to objects allocated on the **JVM heap**.
- **Stack vs Heap:** Local primitive values and reference variables live on the thread stack, while object instances live on the heap.
- **String Immutability:** `String` objects are immutable and stored efficiently in the string pool. Use `StringBuilder` for repeated concatenation inside loops.

## 3. Conditional Statements
Conditional statements control branching logic using boolean or discrete expressions:
- `if / else if / else` evaluates boolean conditions sequentially.
- Enhanced `switch` expressions (Java 14+) return values directly without fall-through bugs using arrow syntax (`->`).
- Always compare `String` contents with `.equals()` (or `Objects.equals()`) rather than `==`, which checks reference identity.

## 4. Loops and Arrays
- **`for` loop:** Best when the iteration count or index progression is known beforehand.
- **`while` loop:** Repeats as long as a boolean condition evaluates to `true`.
- **`do-while` loop:** Guarantees the body executes at least once before checking the condition.
- **Enhanced `for-each` loop:** Cleanly iterates over arrays and `Iterable` collections without manual indexing.
- **Arrays:** Fixed-length contiguous structures using zero-based indexing (`0` to `length - 1`). Invalid indices throw `ArrayIndexOutOfBoundsException`. For resizable sequences, prefer `ArrayList`.

## 5. Object-Oriented Programming (OOP)
- **Encapsulation:** Hide internal state behind `private` fields and expose validated public methods or records.
- **Inheritance:** Reuse and specialize behavior via `extends`; Java supports single class inheritance and multiple interface implementation.
- **Polymorphism:** Method overriding enables dynamic dispatch at runtime based on the actual object type; method overloading resolves at compile time.
- **Abstraction:** Define contracts using `interface` or `abstract class` so callers depend on behavior rather than implementation details.

## 6. Exceptions & Collections
- **Checked vs Unchecked Exceptions:** Checked exceptions (`IOException`, `SQLException`) must be declared or handled; unchecked exceptions (`NullPointerException`, `IllegalArgumentException`) inherit from `RuntimeException`.
- **`try-with-resources`:** Automatically closes streams, sockets, and database connections implementing `AutoCloseable`.
- **Core Collections:** `List` (`ArrayList`, `LinkedList`) preserves insertion order; `Set` (`HashSet`, `TreeSet`) enforces uniqueness; `Map` (`HashMap`, `LinkedHashMap`, `ConcurrentHashMap`) stores key-value pairs with average **O(1)** hash lookup.
