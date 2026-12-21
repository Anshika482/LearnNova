# Computer Networks — Core Protocols & Architecture

## 1. OSI & TCP/IP Reference Models
The **OSI model** separates network communication into seven logical layers:
1. **Physical:** Bits over copper, fiber, or wireless radio.
2. **Data Link:** Frames, MAC addresses, error detection (CRC), Ethernet/Wi-Fi.
3. **Network:** Logical IP addressing, packet forwarding, and routing (IPv4, IPv6, ICMP).
4. **Transport:** End-to-end host process communication, ports, reliability (TCP, UDP).
5. **Session:** Session establishment, checkpointing, and teardown.
6. **Presentation:** Data encoding, compression, and encryption.
7. **Application:** User-facing protocols (HTTP/HTTPS, DNS, SMTP, SSH).

The practical **TCP/IP model** groups these into four layers: Link, Internet, Transport, and Application.

## 2. TCP vs UDP
- **TCP (Transmission Control Protocol):** Connection-oriented and reliable. Uses a **three-way handshake** (`SYN`, `SYN-ACK`, `ACK`), sequence numbers, acknowledgments, retransmissions, flow control (sliding window), and congestion control. Best for HTTP, databases, file transfers, and email.
- **UDP (User Datagram Protocol):** Connectionless with minimal 8-byte header overhead and no handshake or retransmission guarantees. Delivers lower latency for **DNS lookups**, VoIP, gaming, and live video streaming.

## 3. IP Addressing & CIDR Subnetting
IPv4 addresses are 32 bits long, typically written in dotted-decimal notation with a **CIDR prefix length** (e.g., `192.168.10.0/24`).
- Total addresses in a `/p` subnet = `2^(32 - p)`.
- Usable host addresses = `2^(32 - p) - 2` (subtracting the network address and broadcast address).
- Example: `/24` has **256 total** and **254 usable** hosts; `/26` has **64 total** and **62 usable** hosts; `/30` has **2 usable** hosts (common for point-to-point links).
- Private RFC 1918 ranges include `10.0.0.0/8`, `172.16.0.0/12`, and `192.168.0.0/16`.

## 4. DNS, HTTP & TLS Security
- **DNS (Domain Name System):** Translates human-readable domain names into IP addresses hierarchically via Root, TLD, and Authoritative name servers, cached by TTL.
- **HTTP Methods & Status Codes:** `GET` (idempotent read), `POST` (create/action), `PUT` (replace), `PATCH` (partial update), `DELETE` (remove). Status classes: `2xx` success, `3xx` redirect, `4xx` client error (`401` unauthenticated, `403` forbidden, `404` not found), `5xx` server error.
- **HTTPS / TLS:** Encrypts HTTP traffic using asymmetric key exchange (certificates) to agree on fast symmetric session keys, preventing eavesdropping and tampering (man-in-the-middle attacks).

## 5. Routing & NAT
- **Interior Routing:** OSPF (link-state, Dijkstra shortest path) and RIP (distance vector).
- **Exterior Routing:** BGP connects Autonomous Systems across the public internet.
- **NAT (Network Address Translation):** Maps multiple private LAN devices onto a shared public IPv4 address using port translation.
