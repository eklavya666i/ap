/* Listen & Learn content: AP Cybersecurity Unit 3, written from Ira's class notes (Unit 3 – Securing Networks).
   Each lesson is a list of slides. A slide is spoken sentence by sentence; its picture builds up as each sentence starts
   (`at` = sentence index). Check-ins are the teacher's own "Check It" questions where the notes have them. */
(function () {
const B = window.BANK || {qs: []};
// ---- small builders
const N = (id, i, x, y, l, o) => Object.assign({id, i, x, y, l}, o || {});
const S = (key, title, say, vis, o) => Object.assign({k: 'say', key, title, say, vis}, o || {});
const C = (q, o, a, why, ref) => ({k: 'check', q, o, a, why, refKey: ref});
const T = (q, o, a, why, ref) => ({q, o, a, why, refKey: ref});
const bankFor = t => B.qs.filter(q => q.t === t && !q.st).map(q => q.id);
const net = o => Object.assign({v: 'net'}, o);
const cards = (items, cols) => ({v: 'cards', items, cols});
const LESSONS = [];
function lesson(o) {
  const idx = {}; o.slides.forEach((s, i) => { if (s.key) idx[s.key] = i; });
  o.slides.forEach((s, i) => { if (s.k === 'check') s.ref = s.refKey != null ? idx[s.refKey] : Math.max(0, i - 1); });
  (o.test || []).forEach(q => { q.ref = q.refKey != null && idx[q.refKey] != null ? idx[q.refKey] : 0; });
  o.bankRef = o.bankRef != null ? idx[o.bankRef] || 0 : 0;
  LESSONS.push(o);
}

/* =====================================================================================
   1. NETWORK FOUNDATIONS (4.1.A, 4.3.C and the networking basics in the notes)
   ===================================================================================== */
lesson({
  id: 'u3-foundations', title: 'Network foundations', sub: 'Devices, operating systems, updates, IP and MAC addresses, packets, Wireshark',
  slides: [
    S('welcome', 'Welcome to Unit 3', [
      'Welcome to Unit 3: Securing Networks.',
      'Before we look at attacks, we need the building blocks.',
      'First, the devices that connect to a network.',
      'Then, how they find each other, using addresses.',
      'And finally, how data actually travels, in small pieces called packets.'
    ], cards([{i: 'laptop', t: 'Devices', s: 'What connects to a network', at: 2}, {i: 'chip', t: 'Addresses', s: 'IP and MAC', at: 3}, {i: 'doc', t: 'Packets', s: 'How data travels', at: 4}], 3)),
    S('devices', 'Four kinds of computing devices', [
      'A computing device is anything that processes data using hardware and software.',
      'A server provides services to other computers, like websites, file storage, or email.',
      'A personal computer, like a desktop or laptop, is designed for one person.',
      'Handheld devices, like phones, tablets and smartwatches, are small and run on batteries.',
      'And embedded computers are built into other machines to do one specific job, like the controller in a car, a microwave, or a printer.',
      'So every computer is a computing device, but not every computing device is a general-purpose computer.'
    ], cards([{i: 'server', t: 'Server', s: 'Serves websites, files, email', at: 1}, {i: 'laptop', t: 'Personal computer', s: 'Desktops, laptops', at: 2}, {i: 'phone', t: 'Handheld', s: 'Phones, tablets, watches', at: 3}, {i: 'car', t: 'Embedded', s: 'Cars, microwaves, printers', at: 4}], 2)),
    S('iot', 'The Internet of Things', [
      'The Internet of Things, or IoT, is a system of connected everyday devices.',
      'An IoT device can sense, which means collect data, like a thermostat reading the temperature.',
      'It can communicate that data over a network, process it, and then take action, like turning the heat on.',
      'You find IoT in homes, in connected cars, in medical devices like insulin pumps, and in traffic systems and power grids.'
    ], cards([{i: 'iot', t: 'Sense', s: 'Collect data', at: 1}, {i: 'ap', t: 'Communicate', s: 'Over a network', at: 2}, {i: 'chip', t: 'Process', s: 'Compute', at: 2}, {i: 'bell', t: 'Act', s: 'Do something', at: 2}], 2)),
    S('os', 'Hardware, software and the operating system', [
      'Every device is made of hardware and software.',
      'Hardware is the physical part you can touch: chips, circuits, wires, the keyboard and the screen.',
      'Software is the programs and apps that run on it.',
      'In between sits the operating system. It is the software that coordinates everything else.',
      'It manages memory, running programs, files, network connections and user accounts.',
      'Windows and Linux run on PCs, macOS on Macs, Android on most non-Apple phones, iOS on iPhones and iPadOS on iPads.'
    ], {v: 'stack', rows: [{t: 'Apps and programs', s: 'Software: what you use', c: 'hi', at: 2}, {t: 'Operating system', s: 'Manages memory, programs, files, network, accounts', c: 'w', at: 3}, {t: 'Hardware', s: 'Chips, circuits, wires, screen, keyboard', at: 1}]}),
    S('patch', 'Why updates make a device safer', [
      'Operating systems and apps are complex, so they sometimes have weaknesses called vulnerabilities.',
      'When the maker finds one, it releases a small fix called a patch.',
      'Here is the danger. Once a vulnerability becomes public, attackers go looking for devices that have not installed the fix yet.',
      'So installing updates closes known holes before attackers can use them.'
    ], {v: 'stack', title: 'The life of a vulnerability', rows: [{t: '1. A weakness is discovered', s: 'A vulnerability in the software', c: 'w', at: 0}, {t: '2. The vendor releases a patch', s: 'A small update that fixes it', c: 'hi', at: 1}, {t: '3. Attackers target unpatched devices', s: 'The hole is now public', c: 'bad', at: 2}, {t: '4. You install the update', s: 'The known hole is closed', c: 'ok', at: 3}]}),
    C('Why does installing operating system updates make a device more secure?', ['Updates make the device run faster', 'Patches fix known vulnerabilities before attackers can exploit them', 'Updates hide the device from the network', 'Updates delete old files that attackers could steal'], 1,
      'A patch closes a known weakness. Once a weakness is public, attackers look for devices that are still unpatched.', 'patch'),
    S('linux', 'Linux and cybersecurity', [
      'Linux is an open-source operating system. Anyone can study, change and share its code.',
      'It is stable and reliable, so it runs most servers, including web servers and the cloud.',
      'It is controlled mostly from the command line, which makes it powerful for automating tasks with scripts.',
      'And many security tools run on it. Kali Linux, for example, comes with penetration-testing tools already installed.'
    ], cards([{i: 'doc', t: 'Open source', s: 'Code anyone can study', at: 0}, {i: 'server', t: 'Runs servers', s: 'Stable and reliable', at: 1}, {i: 'chip', t: 'Command line', s: 'Scripts and automation', at: 2}, {i: 'shield', t: 'Security tools', s: 'Kali Linux, scanners', at: 3}], 2)),
    S('netparts', 'The parts of a network', [
      'A network is a group of devices that communicate, using cables or wireless signals.',
      'A small network in one home or building is a LAN, a local area network. A WAN connects networks across cities and countries.',
      'Each device has a network interface card, a NIC, so it can connect.',
      'A switch connects devices inside the same network.',
      'A router moves data between different networks, like your network and the internet.',
      'A server stores and shares resources, and the devices that ask for them are called clients.'
    ], net({zones: [{x: 20, y: 30, w: 520, h: 390, l: 'LAN · ONE BUILDING', at: 1}],
      nodes: [N('a', 'laptop', 100, 120, 'Laptop', {s: 'client', at: 2}), N('b', 'pc', 100, 300, 'Desktop', {s: 'client', at: 2}), N('sw', 'sw', 290, 210, 'Switch', {s: 'inside the network', at: 3}), N('srv', 'server', 450, 330, 'Server', {at: 5}), N('r', 'router', 450, 120, 'Router', {s: 'between networks', at: 4}), N('net', 'cloud', 680, 120, 'Internet', {s: 'WAN', at: 4})],
      links: [['a', 'sw', '', 2], ['b', 'sw', '', 2], ['sw', 'srv', '', 5], ['sw', 'r', '', 4], ['r', 'net', '', 4]],
      pk: [{f: 'a', t: 'b', via: ['sw'], at: 3, l: 'data', c: 'n'}, {f: 'b', t: 'net', via: ['sw', 'r'], at: 4, l: 'web', c: 'n', d: 900}]})),
    S('ipmac', 'Two addresses: IP and MAC', [
      'Every device on a network has two kinds of address.',
      'The IP address is a logical address, like a home address. It says where the device is on the network, and it can change.',
      'An IP address has a network part, shared by every device on that network, and a host part that identifies one device.',
      'The MAC address is a physical address, burned into the network card at the factory. It normally never changes.',
      'MAC addresses are written in hexadecimal, using the numbers 0 to 9 and the letters A to F.'
    ], {v: 'table', cols: ['', 'IP address', 'MAC address'], w: [1, 1.6, 1.6], rows: [['Kind', 'Logical: where you are', 'Physical: who you are'], ['Can it change?', 'Yes', 'No, set at the factory'], ['Parts', 'Network part + host part', 'Hexadecimal pairs'], ['Example', '192.168.1.10', '00:1A:2B:3C:4D:5E']], at: [1, 1, 2, 4]}),
    S('ipv', 'IPv4, IPv6, public and private', [
      'There are two versions of IP addresses.',
      'IPv4 uses four numbers from 0 to 255, separated by dots, like 192.168.1.1. That gives about 4.3 billion addresses, which is not enough anymore.',
      'IPv6 uses much longer addresses, so there are enough for a practically unlimited number of devices.',
      'Some addresses are public, like Google\'s DNS at 8.8.8.8. Others are private, used only inside homes and offices, like 192.168.1.1 and 10.0.0.1.'
    ], cards([{t: 'IPv4', s: '4 numbers 0–255 · about 4.3 billion addresses', c: 'w', at: 1}, {t: 'IPv6', s: '128-bit · practically unlimited', c: 'ok', at: 2}, {t: 'Public', s: '8.8.8.8 · reachable on the internet', c: 'hi', at: 3}, {t: 'Private', s: '192.168.1.1 · 10.0.0.1 · inside a building', at: 3}], 2)),
    S('packets', 'Packet switching', [
      'The internet is a packet-switched network.',
      'A big file is not sent in one piece. It is split into small packets, each with a number.',
      'Each packet can take a different route, whichever is fastest at that moment. Choosing the route on the fly is called dynamic routing.',
      'At the other end, the numbers let the packets be put back together in order.',
      'If one packet gets lost, only that one is resent, not the whole file.'
    ], {v: 'split', at: 1}),
    S('design', 'Why the internet is so reliable', [
      'The internet was designed with a few key ideas.',
      'Open protocols: the rules are free for anyone, so any new device can join.',
      'Redundancy: there are backup paths. Watch what happens when one link is cut. The packets simply take another route.',
      'Fault tolerance: if a router fails, the network keeps working.',
      'And scalability: billions of new devices have been added without redesigning the network.'
    ], {v: 'split', at: 0, cut: 2}),
    C('A large file is broken into many smaller pieces. Each piece travels separately and is reassembled at the destination. Which design principle is this?', ['Open protocols', 'Packet switching', 'Redundancy', 'Scalability'], 1,
      'Splitting data into numbered packets that travel separately is packet switching.', 'packets'),
    C('A cable between two routers is cut, and traffic automatically reroutes through a different path. Which principle allows this?', ['Open protocols', 'Redundancy', 'Packet switching', 'Scalability'], 1,
      'Redundancy means backup paths exist, so traffic can go another way when one fails.', 'design'),
    S('wireshark', 'Wireshark: seeing the packets', [
      'Wireshark is a free tool that captures packets as they travel over a network, and lets you look inside them.',
      'It can watch live traffic, or open a saved capture file, called a pcap file. Reviewing saved captures is the most common use.',
      'Capturing live traffic needs administrator, or root, privileges.',
      'Security professionals use it during incident response to see which systems are talking to each other, and to spot suspicious traffic.'
    ], net({nodes: [N('a', 'laptop', 120, 200, 'Laptop'), N('sw', 'sw', 400, 200, 'Network'), N('srv', 'server', 680, 200, 'Server'), N('ws', 'scan', 400, 360, 'Wireshark', {s: 'captures every packet', c: 'hi', at: 0})],
      links: [['a', 'sw'], ['sw', 'srv'], ['sw', 'ws', 'wl', 0]],
      pk: [{f: 'a', t: 'srv', via: ['sw'], l: 'pkt', c: 'n', n: 3, dur: 2600}, {f: 'sw', t: 'ws', l: 'copy', c: 'w', n: 2, dur: 1400, at: 0}],
      notes: [{x: 400, y: 70, t: 'Live capture  ·  or open a saved .pcap file', at: 1}]}))
  ],
  test: [
    T('Billions of new phones, laptops and smart devices were added to the internet without redesigning the whole network. Which characteristic makes this possible?', ['Scalability', 'Packet switching', 'Redundancy', 'Dynamic routing'], 0, 'Scalability is the ability to handle growth without a redesign.', 'design'),
    T('A new company builds a device that connects using the same communication standards as every other device. Which design feature lets it join the network?', ['Fault tolerance', 'Packet switching', 'Open protocols', 'Dynamic routing'], 2, 'Open protocols are free, shared rules, so any device that follows them can join.', 'design'),
    T('If a router fails, the network keeps operating with little disruption because other systems handle the traffic. Which concept is this?', ['Open protocols', 'Fault tolerance', 'Scalability', 'Packet switching'], 1, 'Fault tolerance means the system handles failures gracefully and keeps working.', 'design'),
    T('Routers constantly check network conditions and choose the best path for packets at that moment. What is this called?', ['Dynamic routing', 'Packet switching', 'Redundancy', 'Open protocols'], 0, 'Choosing routes on the fly, as conditions change, is dynamic routing.', 'packets'),
    T('A microwave controller and a car\'s control system are examples of which kind of computing device?', ['Server', 'Personal computer', 'Handheld device', 'Embedded computer'], 3, 'Embedded computers are built into other machines and do one specific job.', 'devices'),
    T('Which software coordinates a device\'s memory, running programs, files, network connections and user accounts?', ['A web browser', 'The operating system', 'The network interface card', 'A firewall'], 1, 'The operating system coordinates all the hardware and software on a device.', 'os'),
    T('Which address is burned into a network card at the factory and normally never changes?', ['IP address', 'MAC address', 'IPv4 address', 'Public address'], 1, 'The MAC address is the physical hardware address set by the manufacturer.', 'ipmac'),
    T('Which device connects computers inside the same local network?', ['Router', 'Switch', 'Server', 'Modem'], 1, 'A switch connects devices within one network. A router moves data between networks.', 'netparts'),
    T('A security analyst opens a saved capture file to see which computers were talking to a suspicious address. Which tool fits best?', ['Wireshark', 'A word processor', 'A vulnerability patch', 'A switch'], 0, 'Wireshark captures and analyzes packets, live or from saved pcap files.', 'wireshark'),
    T('Why do attackers target devices that have not been updated?', ['Old devices have no passwords', 'Known vulnerabilities on unpatched devices are easy to exploit', 'Unpatched devices are always servers', 'Updates make devices invisible'], 1, 'After a vulnerability is made public, unpatched devices still have the hole that attackers already know about.', 'patch')
  ],
  testN: 10
});

/* =====================================================================================
   2. FOUR NETWORK ATTACKS (3.1.A, 3.1.B)
   ===================================================================================== */
const LAN = (extra, opts) => net(Object.assign({nodes: [N('v', 'laptop', 110, 110, 'Ira\'s laptop', {s: '10.0.0.5'}), N('sw', 'sw', 400, 230, 'Switch'), N('gw', 'router', 690, 110, 'Router', {s: 'gateway'}), N('x', 'attacker', 400, 380, 'Attacker', {c: 'bad', at: 0})].concat(extra || []),
  links: [['v', 'sw'], ['sw', 'gw'], ['sw', 'x']]}, opts || {}));
lesson({
  id: 'u3-attacks', title: 'Four network attacks', sub: 'ARP poisoning, MAC flooding, DNS poisoning, Smurf attacks', bank: bankFor('3.1'), bankRef: 'recap',
  slides: [
    S('how', 'How network attacks work', [
      'A network attack uses the way devices talk to each other against them.',
      'The attacker wants to do one of four things: intercept data, steal passwords, disrupt communication, or get in without permission.',
      'Most attacks target the systems devices use to find each other.',
      'We will look at four: ARP poisoning, MAC flooding, DNS poisoning, and the Smurf attack.'
    ], cards([{i: 'scan', t: 'Intercept data', at: 1}, {i: 'lock', t: 'Steal credentials', at: 1}, {i: 'wave', t: 'Disrupt communication', at: 1}, {i: 'attacker', t: 'Gain unauthorized access', c: 'bad', at: 1}], 2)),
    S('arp', 'ARP: matching IP to MAC', [
      'On a local network, devices use both IP addresses and MAC addresses.',
      'The Address Resolution Protocol, ARP, matches an IP address to the right MAC address.',
      'The router keeps these matches in an ARP table. Here it says: 10.0.0.5 belongs to MAC address A A.',
      'So when data arrives for 10.0.0.5, the router sends it to the right laptop.'
    ], net({nodes: [N('v', 'laptop', 110, 110, 'Ira\'s laptop', {s: '10.0.0.5 · MAC AA'}), N('sw', 'sw', 400, 230, 'Switch'), N('gw', 'router', 690, 110, 'Router', {s: 'gateway'})],
      links: [['v', 'sw'], ['sw', 'gw']], notes: [{x: 560, y: 360, t: 'ARP table:  10.0.0.5 → MAC AA', at: 2, w: 300}],
      pk: [{f: 'gw', t: 'v', via: ['sw'], at: 3, l: 'for .5', c: 'ok', n: 2}]})),
    S('arppoison', 'ARP poisoning', [
      'In ARP poisoning, the attacker sends fake ARP messages to the router.',
      'The fake message says: 10.0.0.5 is at MAC address E E, which is the attacker\'s address.',
      'The router believes it and updates its table. Now the table is poisoned.',
      'Traffic meant for Ira\'s laptop goes to the attacker first. The attacker can read it, copy it, change it, and then pass it on, so nobody notices.'
    ], LAN([], {notes: [{x: 590, y: 380, t: 'ARP table:  10.0.0.5 → MAC EE', at: 2, w: 300}],
      pk: [{f: 'x', t: 'gw', via: ['sw'], at: 1, till: 3, l: 'fake ARP', c: 'bad', n: 2}, {f: 'gw', t: 'x', via: ['sw'], at: 3, l: 'for .5', c: 'n', dur: 2000}, {f: 'x', t: 'v', via: ['sw'], at: 3, l: 'copied', c: 'w', d: 1100, dur: 2000}],
      fx: [{id: 'gw', at: 2, c: 'bad'}, {id: 'x', at: 0, c: 'bad'}]})),
    S('onpath', 'An on-path attack', [
      'This is called an on-path attack. You may also hear the older name, man-in-the-middle.',
      'Both devices think they are talking directly to each other. But the attacker is secretly in the middle.',
      'To pull this off, the attacker may fake a MAC address. That is called MAC spoofing.'
    ], net({nodes: [N('a', 'laptop', 120, 200, 'Laptop'), N('x', 'attacker', 400, 200, 'Attacker', {c: 'bad', s: 'in the middle'}), N('b', 'server', 680, 200, 'Server')],
      links: [['a', 'x', 'bad'], ['x', 'b', 'bad']], notes: [{x: 400, y: 70, t: 'Read · copy · modify · forward', at: 1}, {x: 400, y: 360, t: 'MAC spoofing = faking a MAC address', at: 2, w: 340}],
      pk: [{f: 'a', t: 'b', via: ['x'], l: 'data', c: 'n', n: 2, dur: 3000}]})),
    C('Traffic between two computers is being secretly intercepted. Both believe they are talking directly, but an attacker is capturing and possibly changing the data. Which attack is most likely?', ['ARP poisoning', 'MAC flooding', 'DNS poisoning', 'Smurf attack'], 0,
      'Fake ARP messages put the attacker in the middle of the conversation. That is an on-path attack caused by ARP poisoning.', 'arppoison'),
    S('frame', 'Ethernet frames', [
      'Inside a local network, data is delivered by MAC address, not by IP address.',
      'So each packet is wrapped in an Ethernet frame.',
      'The frame has a destination MAC address, which says who should receive it, and a source MAC address, which says who sent it.',
      'Inside is the packet itself, with the IP addresses and the data.',
      'A switch reads the destination MAC address to decide which port to send the frame to.'
    ], {v: 'stack', title: 'An Ethernet frame', rows: [{t: 'Destination MAC', s: '00:1A:2B:3C:4D:5E · who receives it', c: 'hi', at: 2}, {t: 'Source MAC', s: '00:4F:7A:11:92:8B · who sent it', c: 'hi', at: 2}, {t: 'Packet', s: 'IP addresses + the data', c: 'w', at: 3}]}),
    S('switch', 'How a switch normally works', [
      'A switch keeps a MAC address table. It records which device is plugged into which port.',
      'When a frame arrives, the switch sends it only to the port where the destination device is.',
      'So other devices, including an attacker on the same switch, never see it.'
    ], net({nodes: [N('a', 'laptop', 110, 110, 'Laptop A'), N('b', 'pc', 690, 110, 'PC B'), N('c', 'printer', 110, 350, 'Printer'), N('sw', 'sw', 400, 230, 'Switch', {c: 'ok'}), N('x', 'attacker', 690, 350, 'Attacker', {c: 'bad'})],
      links: [['a', 'sw'], ['b', 'sw'], ['c', 'sw'], ['x', 'sw']], notes: [{x: 400, y: 50, t: 'MAC table: A → port 1 · B → port 2 …', at: 0, w: 340}],
      pk: [{f: 'a', t: 'b', via: ['sw'], at: 1, l: 'to B', c: 'ok', n: 2}]})),
    S('macflood', 'MAC flooding', [
      'In MAC flooding, the attacker sends the switch a huge number of frames, each with a different, fake MAC address.',
      'The switch tries to remember them all, and its MAC address table fills up.',
      'When the table is full, the switch can go into broadcast mode. It sends every frame out of every port.',
      'Now the attacker receives copies of everyone\'s traffic. Capturing data this way is called eavesdropping, or sniffing.'
    ], net({nodes: [N('a', 'laptop', 110, 110, 'Laptop A'), N('b', 'pc', 690, 110, 'PC B'), N('c', 'printer', 110, 350, 'Printer'), N('sw', 'sw', 400, 230, 'Switch', {s: 'table full!'}), N('x', 'attacker', 690, 350, 'Attacker', {c: 'bad'})],
      links: [['a', 'sw'], ['b', 'sw'], ['c', 'sw'], ['x', 'sw']], fx: [{id: 'sw', at: 1, c: 'bad'}],
      pk: [{f: 'x', t: 'sw', at: 0, till: 2, l: 'fake MAC', c: 'bad', n: 5, dur: 1200}, {f: 'a', t: 'b', via: ['sw'], at: 2, l: 'to B', c: 'n', dur: 2400}, {f: 'a', t: 'x', via: ['sw'], at: 2, l: 'copy', c: 'bad', dur: 2400}, {f: 'a', t: 'c', via: ['sw'], at: 2, l: 'copy', c: 'w', dur: 2400}]})),
    C('A switch suddenly starts sending traffic to every port. Investigators find thousands of frames with different fake MAC addresses were sent to it. Which attack is this?', ['ARP poisoning', 'MAC flooding', 'DNS poisoning', 'Smurf attack'], 1,
      'Thousands of fake MAC addresses overflow the switch\'s table, so it broadcasts everything. That is MAC flooding.', 'macflood'),
    S('dns', 'DNS: the internet\'s phone book', [
      'People remember names, like example.com. Computers need IP addresses.',
      'The Domain Name System, DNS, translates the name into the IP address.',
      'When you type a website name, your device asks a DNS server: where is example.com?',
      'The DNS server answers with the address, and your browser goes there.'
    ], net({nodes: [N('u', 'laptop', 110, 230, 'Your device'), N('dns', 'server', 400, 90, 'DNS server', {s: 'name → address'}), N('real', 'web', 690, 300, 'example.com', {s: '93.184.216.34', c: 'ok'})],
      links: [['u', 'dns'], ['u', 'real']],
      pk: [{f: 'u', t: 'dns', at: 2, l: 'where is example.com?', c: 'n', dur: 1800, gap: 2200}, {f: 'dns', t: 'u', at: 3, l: '93.184.216.34', c: 'ok', dur: 1800, d: 1900, gap: 2200}, {f: 'u', t: 'real', at: 3, l: 'visit', c: 'ok', d: 3800, dur: 1800, gap: 2200}]})),
    S('dnspoison', 'DNS poisoning', [
      'In DNS poisoning, the attacker plants a fake record in the DNS server.',
      'Now when you ask for the school portal, the DNS server gives you the address of the attacker\'s fake site.',
      'The fake site can look exactly like the real one.',
      'You type your username and password, and the attacker keeps them. This is called credential harvesting.'
    ], net({nodes: [N('u', 'laptop', 110, 230, 'Your device'), N('dns', 'server', 400, 90, 'DNS server', {s: 'fake record!'}), N('real', 'web', 690, 110, 'Real portal', {c: 'dim'}), N('fake', 'web', 690, 340, 'Fake portal', {c: 'bad', s: 'looks identical', at: 1}), N('x', 'attacker', 400, 370, 'Attacker', {c: 'bad'})],
      links: [['u', 'dns'], ['u', 'fake', 'bad', 1], ['x', 'dns', 'bad']], fx: [{id: 'dns', at: 0, c: 'bad'}],
      pk: [{f: 'x', t: 'dns', at: 0, till: 1, l: 'fake record', c: 'bad'}, {f: 'u', t: 'fake', at: 1, l: 'login', c: 'n', dur: 2000}, {f: 'fake', t: 'x', at: 3, l: 'password', c: 'bad', d: 1000, dur: 2000}]})),
    C('Students trying to log in to the school portal land on a page that looks identical to the real one. After entering their passwords, they can\'t log in, and the site turns out to be malicious. What happened?', ['DNS poisoning', 'MAC flooding', 'ARP poisoning', 'Smurf attack'], 0,
      'A fake DNS record sent them to a look-alike site that harvested their credentials.', 'dnspoison'),
    S('dos', 'Denial of service', [
      'A denial of service attack, or DoS, tries to make a system unavailable to the people who should be able to use it.',
      'When many devices attack the same target at the same time, it is a distributed denial of service, a DDoS.',
      'Think of a crowd blocking the entrance to a store, so real customers cannot get in.'
    ], net({nodes: [N('s', 'server', 640, 225, 'Server', {c: 'bad', anim: 'shake'}), N('a1', 'pc', 120, 70, ''), N('a2', 'pc', 120, 170, ''), N('a3', 'pc', 120, 280, ''), N('a4', 'pc', 120, 380, ''), N('u', 'user', 400, 365, 'Real user', {c: 'hi'})],
      links: [['a1', 's'], ['a2', 's'], ['a3', 's'], ['a4', 's'], ['u', 's']],
      pk: [{f: 'a1', t: 's', l: '', c: 'bad', n: 3, dur: 1200}, {f: 'a2', t: 's', l: '', c: 'bad', n: 3, dur: 1300}, {f: 'a3', t: 's', l: '', c: 'bad', n: 3, dur: 1100, at: 1}, {f: 'a4', t: 's', l: '', c: 'bad', n: 3, dur: 1250, at: 1}, {f: 'u', t: 's', l: 'hello?', c: 'n', stop: .8, at: 2, dur: 2200}]})),
    S('smurf', 'The Smurf attack', [
      'A Smurf attack is a kind of denial of service that uses pings. A ping is an ICMP request that asks: are you there?',
      'The attacker sends pings to the network\'s broadcast address, which delivers them to every device.',
      'And here is the trick: the attacker fakes the sender address, so the pings look like they came from the victim.',
      'Every device politely replies to the victim at once. The victim is flooded and stops responding.'
    ], net({nodes: [N('x', 'attacker', 90, 230, 'Attacker', {c: 'bad'}), N('gw', 'router', 300, 230, 'Broadcast', {s: 'to everyone'}), N('d1', 'pc', 520, 70, ''), N('d2', 'laptop', 520, 180, ''), N('d3', 'printer', 520, 290, ''), N('d4', 'phone', 520, 395, ''), N('v', 'server', 720, 230, 'Victim', {s: 'flooded', at: 2})],
      links: [['x', 'gw'], ['gw', 'd1'], ['gw', 'd2'], ['gw', 'd3'], ['gw', 'd4'], ['d1', 'v', '', 3], ['d2', 'v', '', 3], ['d3', 'v', '', 3], ['d4', 'v', '', 3]], fx: [{id: 'v', at: 3, c: 'bad'}],
      pk: [{f: 'x', t: 'gw', at: 1, l: 'ping (from victim)', c: 'bad', dur: 1600, gap: 1800}, {f: 'gw', t: 'd1', at: 1, l: 'ping', c: 'w', d: 1600, gap: 1800}, {f: 'gw', t: 'd3', at: 1, l: 'ping', c: 'w', d: 1600, gap: 1800},
        {f: 'd1', t: 'v', at: 3, l: 'reply', c: 'bad', n: 2, dur: 1400}, {f: 'd2', t: 'v', at: 3, l: 'reply', c: 'bad', n: 2, dur: 1500}, {f: 'd3', t: 'v', at: 3, l: 'reply', c: 'bad', n: 2, dur: 1300}, {f: 'd4', t: 'v', at: 3, l: 'reply', c: 'bad', n: 2, dur: 1450}]})),
    C('A server is overwhelmed and stops responding. Many devices were replying to ICMP requests that seemed to come from the server\'s own address. Which attack is this?', ['ARP poisoning', 'Smurf attack', 'DNS poisoning', 'MAC flooding'], 1,
      'Spoofed pings to a broadcast address make every device reply to the victim at once. That is a Smurf attack.', 'smurf'),
    S('recap', 'The four attacks side by side', [
      'Let\'s put them side by side.',
      'ARP poisoning fakes the IP-to-MAC match, so the attacker sits in the middle.',
      'MAC flooding overflows the switch\'s table, so the attacker can sniff traffic.',
      'DNS poisoning fakes the name-to-address match, sending people to a fake site.',
      'And a Smurf attack uses spoofed pings to a broadcast address to flood a victim.'
    ], {v: 'table', cols: ['Attack', 'What it targets', 'What the attacker gets'], w: [1.1, 1.5, 1.6], rows: [['ARP poisoning', 'IP-to-MAC matching', 'Sits on-path: read, change, forward'], ['MAC flooding', 'The switch\'s MAC table', 'Broadcast mode: sniffing'], ['DNS poisoning', 'Name-to-IP records', 'Fake site: steals passwords'], ['Smurf attack', 'Broadcast pings (ICMP)', 'Victim flooded: denial of service']], at: [1, 2, 3, 4]})
  ],
  test: [
    T('An attacker sends falsified messages that change the mapping between an IP address and a MAC address on a network device. Traffic for another computer now goes to the attacker. Which attack is this?', ['MAC flooding', 'ARP poisoning', 'Smurf attack', 'DNS poisoning'], 1, 'Changing the IP-to-MAC mapping with fake ARP messages is ARP poisoning.', 'arppoison'),
    T('An attacker wants to capture traffic between devices on a LAN, so they overload a switch\'s MAC address table until it broadcasts frames to every port. Which attack is this?', ['Smurf attack', 'MAC flooding', 'DNS poisoning', 'ARP poisoning'], 1, 'Overloading the MAC table so the switch broadcasts everything is MAC flooding.', 'macflood'),
    T('An attacker modifies DNS records so users trying to reach a real website are sent to a fake login page that steals credentials. Which attack is this?', ['ARP poisoning', 'DNS poisoning', 'Smurf attack', 'MAC flooding'], 1, 'Fake DNS records redirect users to a malicious site. That is DNS poisoning.', 'dnspoison'),
    T('What is eavesdropping, also called sniffing?', ['Flooding a server with pings', 'Capturing and recording data as it travels across a network', 'Planting a fake DNS record', 'Faking a MAC address'], 1, 'Sniffing means capturing data in transit so it can be read or copied.', 'macflood'),
    T('What is the difference between a DoS and a DDoS attack?', ['A DDoS attack only targets DNS', 'A DDoS attack comes from many devices at the same time', 'A DoS attack steals passwords', 'There is no difference'], 1, 'A distributed denial of service is launched from many devices at once.', 'dos'),
    T('In an Ethernet frame, what does a switch read to decide where to send it?', ['The source IP address', 'The destination MAC address', 'The website name', 'The data'], 1, 'Switches deliver frames by the destination MAC address.', 'frame')
  ],
  testN: 10
});

/* =====================================================================================
   3. VULNERABILITIES AND RISK (3.1.B, 3.1.C)
   ===================================================================================== */
const BLDG = {x: 160, y: 40, w: 460, h: 370, l: 'THE BUILDING'};
lesson({
  id: 'u3-risk', title: 'Vulnerabilities and risk', sub: 'How attackers get in, the CIA triad, scanners, high, moderate and low risk', bank: bankFor('3.1'), bankRef: 'rank',
  slides: [
    S('vuln', 'What is a network vulnerability?', [
      'A network vulnerability is a weakness in a network\'s design, setup or security controls.',
      'It could let an attacker get in, intercept data, or disrupt communication.',
      'Let\'s walk through the ways attackers take advantage of these weaknesses.'
    ], cards([{i: 'wave', t: 'Malicious traffic', s: 'Flood, scan, spoof', c: 'bad', at: 2}, {i: 'laptop', t: 'Infected device', s: 'Lateral movement', c: 'bad', at: 2}, {i: 'sw', t: 'Open data port', s: 'Plug straight in', c: 'bad', at: 2}, {i: 'ap', t: 'Wireless', s: 'Signals leak, rogue access points', c: 'bad', at: 2}], 2)),
    S('traffic', 'Malicious traffic and missing firewalls', [
      'Attackers can send harmful traffic into a network.',
      'They might flood a system to cause a denial of service, scan the network to map what devices and services exist, or spoof a trusted device.',
      'A network with no firewall, or a badly configured one, is far more exposed. A firewall watches and filters what comes in and goes out.'
    ], net({zones: [{x: 330, y: 40, w: 450, h: 370, l: 'INTERNAL NETWORK'}], nodes: [N('x', 'attacker', 90, 225, 'Attacker', {c: 'bad'}), N('fw', 'fw', 330, 225, 'Firewall', {c: 'ok', at: 2}), N('a', 'server', 600, 120, 'Server'), N('b', 'pc', 600, 330, 'PC')],
      links: [['x', 'fw'], ['fw', 'a'], ['fw', 'b']], pk: [{f: 'x', t: 'a', via: ['fw'], l: 'scan', c: 'bad', till: 2, n: 2}, {f: 'x', t: 'b', via: ['fw'], l: 'flood', c: 'bad', till: 2, n: 2, d: 600}, {f: 'x', t: 'fw', at: 2, l: 'scan', c: 'bad', stop: .92, n: 2}]})),
    S('lateral', 'Lateral movement', [
      'Inside a local network, devices can talk to each other directly.',
      'So if an attacker takes over just one laptop, they can use it as a stepping stone.',
      'From there they scan for other devices, try to open shared files, and exploit other systems.',
      'Moving from one compromised device to others on the same network is called lateral movement.'
    ], net({nodes: [N('a', 'laptop', 110, 120, 'Infected laptop', {c: 'bad'}), N('sw', 'sw', 400, 225, 'Switch'), N('b', 'pc', 690, 90, 'PC'), N('c', 'server', 690, 225, 'File server'), N('d', 'db', 690, 360, 'Database'), N('x', 'attacker', 110, 340, 'Attacker', {c: 'bad'})],
      links: [['a', 'sw'], ['sw', 'b'], ['sw', 'c'], ['sw', 'd'], ['x', 'a', 'wl']], fx: [{id: 'b', at: 3, c: 'bad'}, {id: 'c', at: 3, c: 'bad'}],
      pk: [{f: 'a', t: 'b', via: ['sw'], at: 2, l: 'scan', c: 'bad', dur: 2000}, {f: 'a', t: 'c', via: ['sw'], at: 2, l: 'try', c: 'bad', d: 700, dur: 2000}, {f: 'a', t: 'd', via: ['sw'], at: 2, l: 'exploit', c: 'bad', d: 1400, dur: 2000}]})),
    S('port', 'Open data ports', [
      'Some attacks are physical.',
      'If an attacker plugs a device into an unused network wall port, they are now connected to the switch.',
      'Unless port security is turned on, the network treats that device as legitimate.',
      'From inside, the attacker can launch attacks like MAC flooding, MAC spoofing, or denial of service.'
    ], net({zones: [BLDG], nodes: [N('x', 'attacker', 260, 330, 'Visitor\'s laptop', {c: 'bad', at: 1}), N('wall', 'chip', 260, 150, 'Wall port', {sq: 1}), N('sw', 'sw', 520, 150, 'Switch'), N('a', 'pc', 520, 330, 'Staff PC')],
      links: [['x', 'wall', 'bad', 1], ['wall', 'sw'], ['sw', 'a']], pk: [{f: 'x', t: 'sw', via: ['wall'], at: 3, l: 'attack', c: 'bad', n: 2}], notes: [{x: 390, y: 80, t: 'No port security: treated as legit', at: 2, w: 320}]})),
    S('wireless', 'Wireless signals leak outside', [
      'Wi-Fi signals don\'t stop at the walls. They can reach the parking lot and the sidewalk.',
      'Access points also send out beacon frames. These advertise the network name, called the SSID, and the protocols it supports.',
      'An attacker outside can pick these up, eavesdrop, or try to break the wireless encryption.'
    ], net({zones: [BLDG], nodes: [N('ap', 'ap', 390, 160, 'Access point', {s: 'beacon: "Office"'}), N('a', 'laptop', 260, 320, 'Staff'), N('x', 'attacker', 730, 330, 'Parking lot', {c: 'bad'})],
      links: [['ap', 'a', 'wl'], ['ap', 'x', 'wl bad', 0]], pk: [{f: 'ap', t: 'x', at: 1, l: 'SSID: Office', c: 'w', n: 2, dur: 2400}, {f: 'x', t: 'ap', at: 2, l: 'crack', c: 'bad', d: 1200}]})),
    S('rogue', 'Rogue access points and joining without permission', [
      'A rogue access point is a wireless access point connected to a network without permission.',
      'If an attacker finds an open port, they can plug in their own access point and create a back door.',
      'Now they can connect wirelessly from outside the building, and skip right past the firewall.',
      'If a network doesn\'t require people to log in before joining, attackers can also simply connect, and then attack from inside, where they are harder to spot.'
    ], net({zones: [BLDG], nodes: [N('net', 'cloud', 60, 110, 'Internet'), N('fw', 'fw', 220, 110, 'Firewall', {c: 'ok'}), N('sw', 'sw', 400, 200, 'Switch'), N('srv', 'server', 560, 110, 'Server'), N('rap', 'ap', 400, 340, 'Rogue AP', {c: 'bad', at: 1}), N('x', 'attacker', 730, 360, 'Attacker', {c: 'bad', at: 2})],
      links: [['net', 'fw'], ['fw', 'sw'], ['sw', 'srv'], ['sw', 'rap', 'bad', 1], ['rap', 'x', 'wl bad', 2]], pk: [{f: 'x', t: 'srv', via: ['rap', 'sw'], at: 2, l: 'inside!', c: 'bad', n: 2, dur: 2600}]})),
    S('cia', 'What\'s at stake: the CIA triad', [
      'These weaknesses let attackers intercept data, change data in transit, cause denial of service, and move laterally.',
      'Each one threatens part of the CIA triad.',
      'Confidentiality: keeping information private. Intercepting data breaks it.',
      'Integrity: making sure data is accurate. Altering data breaks it.',
      'Availability: making sure systems work when needed. A denial of service breaks it.'
    ], {v: 'triad', at: [2, 3, 4]}),
    C('An attacker takes over one employee laptop and uses it to reach other computers and shared files on the same network. What is this called?', ['Lateral movement', 'Beacon framing', 'Packet switching', 'Port security'], 0,
      'Using one compromised device to reach others on the same network is lateral movement.', 'lateral'),
    S('scanner', 'Vulnerability scanners', [
      'Security teams don\'t wait for attackers to find weaknesses. They use automated vulnerability scanners.',
      'Common ones are Nessus, OpenVAS and Nmap.',
      'A scanner checks networks, devices and apps for known weaknesses, and produces a report.',
      'The report lists each vulnerability found, how severe it is, and how to fix it.'
    ], cards([{i: 'scan', t: 'Nessus · OpenVAS · Nmap', s: 'Scan for known weaknesses', c: 'hi', at: 1}, {i: 'doc', t: 'Vulnerabilities found', at: 3}, {i: 'bell', t: 'Severity of each', c: 'w', at: 3}, {i: 'shield', t: 'How to fix it', c: 'ok', at: 3}], 2)),
    S('likely', 'How likely is an attack?', [
      'Not every vulnerability is equally risky.',
      'Some are easy to exploit. Others need advanced skills, special tools, or a lot of time and effort.',
      'So when teams assess risk, they ask two questions. How likely is it that an attacker could exploit this? And how much damage would it do?'
    ], cards([{t: 'Likelihood', s: 'How easy is it to exploit?', c: 'w', at: 2}, {t: 'Impact', s: 'How much damage would it do?', c: 'bad', at: 2}], 2)),
    S('levels', 'High, moderate and low risk', [
      'A high-risk vulnerability lets an attacker easily cause serious damage. For example, weak Wi-Fi encryption that opens a path to an internal server.',
      'A moderate-risk vulnerability helps attackers gather information, but doesn\'t give them direct access. For example, a firewall that allows ping requests, so attackers can map which devices are active.',
      'A low-risk vulnerability is hard to exploit and has little impact. For example, beacon frames that only reveal that a network exists.',
      'Low risks are still written down and watched, but they are fixed last.'
    ], {v: 'stack', rows: [{t: 'High risk', s: 'Easy to exploit, serious damage · weak Wi-Fi encryption', c: 'bad', at: 0}, {t: 'Moderate risk', s: 'Gathers information · ICMP pings allowed', c: 'w', at: 1}, {t: 'Low risk', s: 'Hard to exploit, little impact · beacon frames', c: 'ok', at: 2}]}),
    S('rank', 'Ranking the risks', [
      'Here is how the notes rank five vulnerabilities, from highest to lowest risk.',
      'An infected employee laptop is highest, because the attacker is already inside and can move laterally.',
      'Weak wireless encryption is next: someone outside the building could join and reach internal systems.',
      'An open network port is lower, because the attacker needs physical access to plug in.',
      'Allowing ICMP pings only helps with reconnaissance. And broadcasting beacon frames is lowest: it only reveals that the network exists.'
    ], {v: 'table', cols: ['Rank', 'Vulnerability', 'Why'], w: [.5, 1.4, 2.2], rows: [['1', 'Infected laptop', 'Already inside: lateral movement, data theft'], ['2', 'Weak wireless encryption', 'Outsider can join and reach internal systems'], ['3', 'Open network port', 'Needs physical access to plug in'], ['4', 'ICMP traffic allowed', 'Reconnaissance only, no direct access'], ['5', 'Beacon frames', 'Only reveals the network exists']], at: [1, 2, 3, 4, 4], rowfx: [{row: 0, at: 1, c: 'bad'}, {row: 4, at: 4, c: 'ok'}]}),
    C('Which of these is the highest-risk vulnerability?', ['Beacon frames broadcast the network name', 'An employee laptop on the network is infected with malware', 'The firewall allows ICMP ping requests', 'An unused network port is in a locked closet'], 1,
      'An infected laptop means the attacker is already inside the network and can move to other systems.', 'rank')
  ],
  test: [
    T('A firewall is not configured to block ICMP traffic, so attackers can ping to find active devices. What level of risk is this, according to the notes?', ['High', 'Moderate', 'Low', 'No risk'], 1, 'It helps attackers gather information and map the network, but gives no direct access, so it is moderate.', 'levels'),
    T('An attacker plugs their own wireless access point into an open port inside a building. What is this device called?', ['A rogue access point', 'A beacon frame', 'A NIC', 'A vulnerability scanner'], 0, 'An access point connected without permission is a rogue access point.', 'rogue'),
    T('Which part of the CIA triad does a denial of service attack threaten most?', ['Confidentiality', 'Integrity', 'Availability', 'Authentication'], 2, 'Denial of service makes systems unavailable to the people who need them.', 'cia'),
    T('An attacker changes data while it travels across the network. Which part of the CIA triad is broken?', ['Confidentiality', 'Integrity', 'Availability', 'Scalability'], 1, 'Integrity means data is accurate and unaltered.', 'cia'),
    T('What does a vulnerability scanner report usually include?', ['Only the network name', 'Vulnerabilities found, their severity, and how to fix them', 'A list of employees\' passwords', 'The location of every attacker'], 1, 'Scanner reports list each weakness, how severe it is, and recommendations to fix it.', 'scanner'),
    T('Why can Wi-Fi create risks that a wired network does not?', ['Wi-Fi signals can reach outside the building', 'Wi-Fi never uses encryption', 'Wi-Fi devices have no MAC address', 'Wi-Fi is always slower'], 0, 'Wireless signals can extend to parking lots and sidewalks, where attackers can pick them up.', 'wireless'),
    T('Which two things do security teams weigh when they assess the risk of a vulnerability?', ['Price and color', 'Likelihood and impact', 'Speed and storage', 'Name and location'], 1, 'Risk combines how likely an exploit is with how much damage it would do.', 'likely')
  ],
  testN: 10
});


/* =====================================================================================
   4. MANAGERIAL CONTROLS AND WIRELESS SECURITY (3.2.A, 3.2.B)
   ===================================================================================== */
const BLDG2 = {x: 150, y: 40, w: 420, h: 370, l: 'OFFICE'};
lesson({
  id: 'u3-policy', title: 'Policies and wireless security', sub: 'Router, switch, VPN and Wi-Fi policies; hiding networks, signal range, WPA3, MAC filtering', bank: bankFor('3.2'), bankRef: 'summary',
  slides: [
    S('controls', 'Two kinds of controls', [
      'Organizations protect networks with two kinds of controls.',
      'Technical controls are technologies, like firewalls, encryption and login systems.',
      'Managerial controls are the policies, procedures and rules that say how that technology must be set up and used.',
      'Policies make security consistent. Instead of every administrator deciding for themselves, the policy sets the minimum rules for routers, switches, VPNs and Wi-Fi.'
    ], cards([{i: 'fw', t: 'Technical controls', s: 'Firewalls, encryption, authentication', c: 'hi', at: 1}, {i: 'doc', t: 'Managerial controls', s: 'Policies, procedures, rules', c: 'w', at: 2}], 2)),
    S('router', 'Router security policy', [
      'Routers connect the inside network to the outside, so attackers love to target them.',
      'A router policy might ban local user accounts. Administrators log in through one central authentication server instead. That makes it easy to manage accounts, shut off a stolen one, and track who did what.',
      'It might disable unnecessary services. Telnet sends everything, even passwords, in plain text, so it is replaced by SSH, which is encrypted.',
      'And it might require a firewall, either built into the router or as a separate device.'
    ], net({nodes: [N('adm', 'user', 100, 110, 'Admin'), N('auth', 'server', 100, 330, 'Auth server', {s: 'central accounts', c: 'ok', at: 1}), N('r', 'router', 420, 200, 'Router'), N('x', 'attacker', 420, 380, 'Eavesdropper', {c: 'bad', at: 2}), N('fw', 'fw', 690, 200, 'Firewall', {c: 'ok', at: 3})],
      links: [['adm', 'r'], ['adm', 'auth', '', 1], ['r', 'x', 'wl bad', 2], ['r', 'fw', '', 3]],
      pk: [{f: 'adm', t: 'r', at: 2, till: 3, l: 'Telnet: password', c: 'bad', dur: 2200}, {f: 'r', t: 'x', at: 2, till: 3, l: 'readable!', c: 'bad', d: 1100, dur: 1800}, {f: 'adm', t: 'r', at: 3, l: 'SSH: 🔒', c: 'ok', dur: 2200}]})),
    S('switchpol', 'Switch security policy', [
      'Switches control how devices inside the network talk to each other.',
      'Like routers, switch administrators log in through a central server, not local accounts.',
      'Port security limits which devices can use a switch port, or how many devices can connect to it.',
      'And MAC filtering allows only approved MAC addresses. If an unknown device plugs in, the switch blocks it.'
    ], net({nodes: [N('ok1', 'pc', 110, 110, 'Approved PC', {c: 'ok', s: 'MAC on the list'}), N('sw', 'sw', 400, 225, 'Switch', {s: 'port security + MAC filtering'}), N('srv', 'server', 690, 225, 'Server'), N('x', 'laptop', 110, 350, 'Unknown laptop', {c: 'bad', s: 'MAC not on the list'})],
      links: [['ok1', 'sw'], ['sw', 'srv'], ['x', 'sw']], pk: [{f: 'ok1', t: 'srv', via: ['sw'], at: 1, l: 'allowed', c: 'ok', n: 2}, {f: 'x', t: 'sw', at: 2, l: 'connect?', c: 'bad', stop: .85, dur: 1800}]})),
    S('vpn', 'VPN security policy', [
      'Employees working from home reach the office network through a VPN, a virtual private network.',
      'A VPN creates an encrypted tunnel between their device and the organization\'s network.',
      'Because a VPN leads straight inside, the policy says which job roles may use it, and requires strong sign-in, like multi-factor authentication or public and private keys, so a stolen password isn\'t enough.',
      'It also bans split tunneling. That\'s when some traffic goes through the VPN and the rest goes straight to the internet. An attacker could use that open internet side to reach the device while it is connected inside.'
    ], net({zones: [{x: 470, y: 40, w: 310, h: 370, l: 'OFFICE NETWORK', c: 'z3'}], nodes: [N('home', 'laptop', 100, 225, 'Remote worker', {s: 'MFA to sign in'}), N('gw', 'lock', 520, 225, 'VPN gateway', {c: 'ok'}), N('srv', 'server', 690, 225, 'Files'), N('net', 'cloud', 300, 365, 'Internet', {at: 3}), N('x', 'attacker', 110, 365, 'Attacker', {c: 'bad', at: 3})],
      links: [['home', 'gw', 'ok'], ['gw', 'srv'], ['home', 'net', 'bad', 3], ['net', 'x', 'bad', 3]],
      pk: [{f: 'home', t: 'srv', via: ['gw'], at: 1, l: '🔒 tunnel', c: 'ok', n: 2, dur: 2600}, {f: 'x', t: 'home', via: ['net'], at: 3, l: 'way in', c: 'bad', dur: 2400}]})),
    S('wifipol', 'Wireless security policy', [
      'Wi-Fi is convenient, but its signal leaves the building, so it gets its own policy.',
      'First, require users to sign in before connecting. Many organizations use the Extensible Authentication Protocol, EAP, linked to an approved authentication server.',
      'Second, encrypt all wireless traffic, for example with AES encryption and a minimum key length.',
      'Third, consider disabling beacon frames, so the network doesn\'t announce itself to everyone nearby.'
    ], cards([{i: 'user', t: 'Require sign-in', s: 'EAP login', c: 'hi', at: 1}, {i: 'lock', t: 'Encrypt traffic', s: 'AES, minimum key length', c: 'ok', at: 2}, {i: 'ap', t: 'Disable beacon frames', s: 'Don\'t announce the network', c: 'w', at: 3}], 3)),
    C('A policy says all administrator logins must use an approved authentication server, and Telnet must be disabled. Which device does this policy mainly protect?', ['Router', 'Switch', 'VPN', 'Wireless network'], 0,
      'Central admin logins and disabling Telnet are part of a router security policy.', 'router'),
    C('Network ports must allow only approved devices, and unknown devices are blocked with MAC filtering. Which device does this policy apply to?', ['Router', 'Switch', 'VPN', 'Wireless network'], 1,
      'Port security and MAC filtering on ports are part of a switch security policy.', 'switchpol'),
    S('hide', 'Hiding a wireless network', [
      'An access point normally sends out beacon frames. They announce the network name, the SSID, its encryption, and what it can do.',
      'Attackers use these to find nearby networks fast.',
      'If you turn off beacon broadcasting, the network no longer appears in the list of available Wi-Fi. People must type the name to join.',
      'It doesn\'t make the network completely invisible, but it is harder to find and learn about.'
    ], net({zones: [BLDG2], nodes: [N('ap', 'ap', 360, 150, 'Access point', {s: 'beacon: "Office"'}), N('a', 'laptop', 260, 330, 'Staff', {s: 'types the name'}), N('x', 'attacker', 710, 230, 'Attacker', {c: 'bad', s: 'scanning'})],
      links: [['ap', 'a', 'wl'], ['ap', 'x', 'wl']], fx: [{id: 'ap', at: 2, l: 'Access point', c: 'ok'}],
      pk: [{f: 'ap', t: 'x', at: 0, till: 2, l: 'SSID: Office', c: 'w', n: 2}, {f: 'ap', t: 'a', at: 2, l: 'joined', c: 'ok', dur: 2200}]})),
    S('range', 'Controlling signal range', [
      'A Wi-Fi signal can spill into the parking lot, nearby buildings and the sidewalk.',
      'Anyone there could try to connect.',
      'So turn the transmit power down until the signal covers only the space you need.',
      'Some antennas can also aim the signal in one direction instead of everywhere.'
    ], net({zones: [BLDG2], nodes: [N('ap', 'ap', 360, 225, 'Access point'), N('a', 'laptop', 240, 330, 'Staff'), N('x', 'attacker', 720, 230, 'Parking lot', {c: 'bad'})],
      links: [['ap', 'a', 'wl'], ['ap', 'x', 'wl bad', 0, 2]], marks: [{k: 'x', x: 620, y: 228, at: 2}],
      pk: [{f: 'ap', t: 'x', at: 0, till: 2, l: 'Wi-Fi', c: 'w', n: 2}, {f: 'ap', t: 'x', at: 2, l: 'Wi-Fi', c: 'n', stop: .62, n: 2}], notes: [{x: 360, y: 80, t: 'Lower power · aim the antenna', at: 2, w: 300}]})),
    S('proto', 'Wireless encryption: which protocols to use', [
      'Wireless data travels through the air, so without encryption anyone nearby could read it.',
      'Some older protocols have known flaws and should not be used: WEP, WPS, and the original WPA. Attackers can often break them.',
      'Modern networks should use WPA3. It has stronger encryption and better protection against attacks.'
    ], {v: 'table', cols: ['Protocol', 'Verdict'], w: [1.5, 1.7], rows: [['WEP · Wired Equivalent Privacy', 'Broken: do not use'], ['WPS · Wi-Fi Protected Setup', 'Weak: do not use'], ['WPA (original)', 'Weak: do not use'], ['WPA3', 'Use this: strongest protection']], at: [1, 1, 1, 2], rowfx: [{row: 0, at: 1, c: 'bad'}, {row: 1, at: 1, c: 'bad'}, {row: 2, at: 1, c: 'bad'}, {row: 3, at: 2, c: 'ok'}]}),
    S('auth', 'Controlling who connects', [
      'Even with strong encryption, you still decide who is allowed on.',
      'Authentication makes people prove who they are: a password, a user login, or multi-factor authentication.',
      'MAC filtering lets the access point accept only approved MAC addresses, and block any unknown device.'
    ], net({nodes: [N('ap', 'ap', 400, 220, 'Access point', {s: 'WPA3 + login + MAC filter', c: 'ok'}), N('a', 'phone', 110, 110, 'Approved phone', {c: 'ok'}), N('b', 'laptop', 690, 110, 'Approved laptop', {c: 'ok'}), N('x', 'laptop', 400, 375, 'Unknown device', {c: 'bad', r: 30})],
      links: [['a', 'ap', 'wl'], ['b', 'ap', 'wl'], ['x', 'ap', 'wl']],
      pk: [{f: 'a', t: 'ap', at: 1, l: 'login ✓', c: 'ok', dur: 2000}, {f: 'b', t: 'ap', at: 1, l: 'login ✓', c: 'ok', d: 800, dur: 2000}, {f: 'x', t: 'ap', at: 2, l: 'MAC?', c: 'bad', stop: .7, dur: 1800}]})),
    S('summary', 'Putting wireless security together', [
      'So, four ways to protect a wireless network.',
      'Reduce visibility, by disabling beacon frames.',
      'Control the signal range, with lower power and aimed antennas.',
      'Encrypt the traffic with WPA3.',
      'And restrict who connects, with authentication and MAC filtering. Used together, they make the network much harder to attack.'
    ], cards([{i: 'ap', t: 'Reduce visibility', s: 'Disable beacon frames', at: 1}, {i: 'wave', t: 'Control range', s: 'Lower power, aim antennas', at: 2}, {i: 'lock', t: 'Encrypt', s: 'WPA3 · AES', c: 'ok', at: 3}, {i: 'user', t: 'Restrict access', s: 'Login, MFA, MAC filtering', c: 'hi', at: 4}], 2)),
    C('In the wireless investigation, the Wi-Fi signal reaches the parking lot. Which change would reduce the risk of attackers connecting from there?', ['Disable authentication', 'Reduce the wireless signal strength', 'Enable WEP', 'Increase the signal strength'], 1,
      'Lowering the transmit power shrinks the coverage so the signal stays inside the building.', 'range')
  ],
  test: [
    T('Remote employees must use multi-factor authentication before reaching the company\'s internal network. Which system does this policy apply to?', ['Router', 'Switch', 'VPN', 'Wireless network'], 2, 'Strong authentication for remote access is part of a VPN security policy.', 'vpn'),
    T('Users must authenticate to the company Wi-Fi with EAP, and all wireless traffic must be encrypted with AES. Which system does this policy apply to?', ['Router', 'Switch', 'VPN', 'Wireless network'], 3, 'EAP sign-in and AES encryption are part of a wireless security policy.', 'wifipol'),
    T('Employees may not use split tunneling while connected remotely. All traffic must go through the encrypted connection. Which system is this?', ['Router', 'Switch', 'VPN', 'Wireless network'], 2, 'Split tunneling is a VPN setting, so this is a VPN policy.', 'vpn'),
    T('The organization requires a firewall to filter traffic entering and leaving the network. Which device is this policy most closely tied to?', ['Router', 'Switch', 'VPN', 'Wireless network'], 0, 'The notes list requiring a firewall as part of the router security policy.', 'router'),
    T('The office Wi-Fi uses WEP encryption. Why is this a problem?', ['WEP has known vulnerabilities that attackers can exploit', 'WEP stops users from connecting', 'WEP only works with routers', 'WEP is too slow'], 0, 'WEP is an old protocol with known flaws. Use WPA3.', 'proto'),
    T('An attacker in the parking lot can see the network name when scanning for Wi-Fi. Which feature lets them see it?', ['Signal direction control', 'Beacon frame broadcasting', 'MAC filtering', 'Encryption keys'], 1, 'Beacon frames advertise the SSID to anyone nearby.', 'hide'),
    T('Which security feature restricts which devices are allowed to connect to the wireless network?', ['MAC filtering', 'Signal amplification', 'Beacon broadcasting', 'DNS filtering'], 0, 'MAC filtering allows only approved hardware addresses.', 'auth'),
    T('Why do organizations replace Telnet with SSH?', ['Telnet sends information in plain text; SSH is encrypted', 'SSH is faster to type', 'Telnet only works on Wi-Fi', 'SSH hides the network name'], 0, 'Telnet traffic, including passwords, can be read if intercepted. SSH encrypts it.', 'router'),
    T('Which of these is a managerial control?', ['A firewall', 'An encryption algorithm', 'A written policy that bans local router accounts', 'A network cable'], 2, 'Managerial controls are policies and procedures. The others are technical controls.', 'controls')
  ],
  testN: 10
});

/* =====================================================================================
   5. SEGMENTATION (3.3.A, 3.3.B)
   ===================================================================================== */
lesson({
  id: 'u3-segment', title: 'Network segmentation', sub: 'DMZ, subnetting, VLANs and port security', bank: bankFor('3.3'), bankRef: 'compare',
  slides: [
    S('flat', 'The problem with one big network', [
      'Many organizations connect hundreds or thousands of devices.',
      'If they are all on one big network, an attacker who takes over one device can reach almost everything else.',
      'Watch the infection spread from one laptop to the whole network.'
    ], net({nodes: [N('a', 'laptop', 110, 110, 'Laptop', {c: 'bad'}), N('b', 'pc', 110, 340, 'PC'), N('sw', 'sw', 400, 225, 'One big switch'), N('c', 'db', 690, 90, 'Finance DB'), N('d', 'cam', 690, 225, 'Cameras'), N('e', 'server', 690, 360, 'HR server')],
      links: [['a', 'sw'], ['b', 'sw'], ['sw', 'c'], ['sw', 'd'], ['sw', 'e']], fx: [{id: 'b', at: 2, c: 'bad'}, {id: 'c', at: 2, c: 'bad'}, {id: 'd', at: 2, c: 'bad'}, {id: 'e', at: 2, c: 'bad'}],
      pk: [{f: 'a', t: 'c', via: ['sw'], at: 1, l: 'attack', c: 'bad', dur: 1800}, {f: 'a', t: 'e', via: ['sw'], at: 1, l: 'attack', c: 'bad', d: 600, dur: 1800}, {f: 'a', t: 'd', via: ['sw'], at: 1, l: 'attack', c: 'bad', d: 1200, dur: 1800}]})),
    S('seg', 'Segmentation: smaller, separate networks', [
      'Network segmentation divides a network into smaller, isolated sections called segments, or subnets.',
      'Now if a laptop on the staff segment is compromised, the attack can\'t easily spread to the finance segment.',
      'Segments also let you apply different security to different areas. Fewer devices are exposed, and the attacker can\'t move as far.'
    ], net({zones: [{x: 20, y: 30, w: 330, h: 390, l: 'STAFF SEGMENT', c: 'z2'}, {x: 450, y: 30, w: 330, h: 390, l: 'FINANCE SEGMENT', c: 'z3'}],
      nodes: [N('a', 'laptop', 120, 130, 'Laptop', {c: 'bad'}), N('b', 'pc', 120, 320, 'PC'), N('fw', 'fw', 400, 225, 'Firewall', {c: 'ok'}), N('c', 'db', 640, 130, 'Finance DB', {c: 'ok'}), N('e', 'server', 640, 320, 'HR server', {c: 'ok'})],
      links: [['a', 'b'], ['a', 'fw'], ['fw', 'c'], ['fw', 'e']], pk: [{f: 'a', t: 'c', via: ['fw'], at: 1, l: 'attack', c: 'bad', stop: .48, dur: 2200}]})),
    S('zones', 'Different segments, different security', [
      'Not every part of a network needs the same protection.',
      'Public website servers sit in a lower security zone, because the public must reach them.',
      'Employee workstations sit in a medium zone.',
      'And financial or HR databases sit in a high security zone, with the strictest rules.'
    ], {v: 'table', cols: ['Network segment', 'Security level'], w: [1.6, 1], rows: [['Public website servers', 'Lower'], ['Employee workstations', 'Medium'], ['Financial or HR databases', 'High']], at: [1, 2, 3], rowfx: [{row: 0, at: 1, c: 'hi'}, {row: 2, at: 3, c: 'bad'}]}),
    S('dmz', 'The DMZ, or screened subnet', [
      'Websites and email servers must be reachable from the internet, which makes them exposed.',
      'So they go in a DMZ, short for demilitarized zone. It is a segment that sits between the internet and the internal network.',
      'Firewalls screen the traffic on both sides, which is why it is also called a screened subnet.',
      'Internet users can reach the web server. But if an attacker breaks into that server, the inner firewall still blocks them from the internal network.'
    ], net({zones: [{x: 210, y: 30, w: 250, h: 390, l: 'DMZ', c: 'z1', at: 1}, {x: 560, y: 30, w: 225, h: 390, l: 'INTERNAL', c: 'z3', at: 1}],
      nodes: [N('net', 'cloud', 80, 225, 'Internet'), N('fw1', 'fw', 210, 225, 'Firewall', {at: 2}), N('web', 'web', 335, 120, 'Web server'), N('mail', 'server', 335, 330, 'Email server'), N('fw2', 'fw', 560, 225, 'Firewall', {at: 2}), N('db', 'db', 690, 225, 'Customer DB', {c: 'ok'})],
      links: [['net', 'fw1'], ['fw1', 'web'], ['fw1', 'mail'], ['web', 'fw2'], ['fw2', 'db']], fx: [{id: 'web', at: 3, c: 'bad'}],
      pk: [{f: 'net', t: 'web', via: ['fw1'], at: 3, l: 'visit site', c: 'ok', till: 3, dur: 2200}, {f: 'net', t: 'web', via: ['fw1'], at: 2, till: 3, l: 'visit', c: 'ok', n: 2}, {f: 'web', t: 'db', via: ['fw2'], at: 3, l: 'attack', c: 'bad', stop: .52, d: 400, dur: 2000}]})),
    C('A company must let the public reach its website but keep its customer database private. Where should the web server go?', ['In the DMZ (screened subnet)', 'On the same switch as the database', 'Inside each employee\'s laptop', 'Outside every firewall'], 0,
      'Public-facing servers go in the DMZ, so a break-in there doesn\'t give direct access to the internal network.', 'dmz'),
    S('subnet', 'Subnetting', [
      'Another way to segment is subnetting: dividing one large network into smaller networks using IP address ranges.',
      'A company might give employee computers, servers, security cameras, printers and IoT devices each their own subnet.',
      'A subnet mask tells which part of an IP address is the network and which part is the device. With the mask 255.255.255.0, the first three numbers name the network.',
      'So 192.168.1.10 is on network 192.168.1, as device number 10. If one subnet is compromised, fewer devices are exposed.'
    ], {v: 'stack', title: 'One network, split by IP ranges', rows: [{t: '192.168.10.x · Employee computers', c: 'hi', at: 1}, {t: '192.168.20.x · Servers', c: 'ok', at: 1}, {t: '192.168.30.x · Cameras and IoT', c: 'w', at: 1}, {t: 'Mask 255.255.255.0 → first 24 bits = network', s: '192.168.1.10 = network 192.168.1 · device 10', at: 2}]}),
    S('vlan', 'VLANs: separate networks on one switch', [
      'Switches can create VLANs, virtual local area networks.',
      'A VLAN groups devices into separate logical networks, even when they plug into the very same switch.',
      'In a school, students might be VLAN 10, teachers VLAN 20, administration VLAN 30, and security cameras VLAN 40.',
      'A student computer can\'t talk directly to the admin systems without permission, even though they share the switch.'
    ], net({nodes: [N('sw', 'sw', 400, 225, 'One switch', {r: 40}), N('s', 'laptop', 110, 100, 'Students', {s: 'VLAN 10', c: 'hi', at: 2}), N('t', 'pc', 690, 100, 'Teachers', {s: 'VLAN 20', c: 'ok', at: 2}), N('a', 'server', 110, 350, 'Admin', {s: 'VLAN 30', c: 'w', at: 2}), N('c', 'cam', 690, 350, 'Cameras', {s: 'VLAN 40', at: 2})],
      links: [['s', 'sw'], ['t', 'sw'], ['a', 'sw'], ['c', 'sw']], pk: [{f: 's', t: 'a', via: ['sw'], at: 3, l: 'grades?', c: 'bad', stop: .5, dur: 2000}]})),
    S('portsec', 'Port security', [
      'Port security limits how many MAC addresses can connect to each switch port.',
      'A port for one desktop computer might allow just one MAC address. Any other device is blocked.',
      'That also stops MAC flooding. The attacker\'s flood of fake MAC addresses can\'t overflow the switch\'s table, because the port refuses them.'
    ], net({nodes: [N('pc', 'pc', 110, 110, 'Desktop', {s: 'the 1 allowed MAC', c: 'ok'}), N('sw', 'sw', 420, 225, 'Switch', {s: 'max 1 MAC per port', c: 'ok'}), N('x', 'attacker', 110, 350, 'Attacker', {c: 'bad'}), N('srv', 'server', 700, 225, 'Server')],
      links: [['pc', 'sw'], ['x', 'sw'], ['sw', 'srv']], pk: [{f: 'pc', t: 'srv', via: ['sw'], at: 1, l: 'ok', c: 'ok'}, {f: 'x', t: 'sw', at: 2, l: 'fake MAC', c: 'bad', n: 4, stop: .82, dur: 1300}]})),
    S('compare', 'Four ways to segment', [
      'Here are the four techniques together.',
      'A DMZ separates public systems from the internal network, using firewalls.',
      'Subnetting splits a large network into smaller IP networks.',
      'VLANs separate groups of devices on the same switch.',
      'And port security limits which devices can connect to each switch port.'
    ], {v: 'table', cols: ['Method', 'Separates', 'Example'], w: [.9, 1.3, 1.8], rows: [['DMZ', 'Public systems from internal', 'Web server reachable, database hidden'], ['Subnetting', 'Big network into IP ranges', 'Employees and servers on different subnets'], ['VLAN', 'Groups on one switch', 'Students and teachers on the same switch'], ['Port security', 'Devices on a switch port', 'Desk port allows only one device']], at: [1, 2, 3, 4]}),
    C('Student and teacher computers plug into the same school switch but are kept in separate logical networks. Which technique is this?', ['DMZ', 'VLAN', 'Port security', 'Packet switching'], 1,
      'VLANs create separate logical networks on the same physical switch.', 'vlan')
  ],
  test: [
    T('Why does network segmentation improve security?', ['It makes the internet faster', 'It limits how far an attacker can move if one device is compromised', 'It removes the need for passwords', 'It puts every device on one network'], 1, 'Isolated segments contain an attack and reduce how many devices are exposed.', 'seg'),
    T('What is another name for a DMZ?', ['A screened subnet', 'A VLAN', 'A beacon frame', 'A packet'], 0, 'Firewalls screen traffic on both sides of the DMZ, so it is called a screened subnet.', 'dmz'),
    T('Which switch feature limits how many MAC addresses can connect to a port, which also helps stop MAC flooding?', ['VLAN tagging', 'Port security', 'DNS', 'Split tunneling'], 1, 'Port security caps the MAC addresses per port.', 'portsec'),
    T('With the subnet mask 255.255.255.0, which part of 192.168.1.10 identifies the network?', ['192', '192.168.1', '10', '168.1.10'], 1, 'That mask makes the first 24 bits, the first three numbers, the network portion.', 'subnet'),
    T('Which segment usually needs the strongest protection?', ['A public web server', 'A database of sensitive customer records', 'A guest Wi-Fi network', 'A network printer'], 1, 'Sensitive data belongs in the highest security zone.', 'zones'),
    T('A hacker breaks into the company\'s web server in the DMZ. Why can\'t they directly reach the internal database?', ['The web server is turned off', 'A firewall between the DMZ and the internal network blocks them', 'The database has no IP address', 'DMZ servers have no network cables'], 1, 'The inner firewall separates the DMZ from the internal network.', 'dmz')
  ],
  testN: 10
});

/* =====================================================================================
   6. FIREWALLS (3.4.A–D)
   ===================================================================================== */
const FWNET = (o) => net(Object.assign({zones: [{x: 470, y: 30, w: 310, h: 390, l: 'INSIDE', c: 'z3'}], nodes: [N('net', 'cloud', 90, 225, 'Internet'), N('fw', 'fw', 470, 225, 'Firewall', {r: 40}), N('in', 'pc', 670, 120, 'Employee'), N('srv', 'server', 670, 330, 'Web server')],
  links: [['net', 'fw'], ['fw', 'in'], ['fw', 'srv']]}, o));
lesson({
  id: 'u3-firewalls', title: 'Firewalls', sub: 'Stateless, stateful and next-generation firewalls; ACL rules; iptables; placement', bank: bankFor('3.4'), bankRef: 'order',
  slides: [
    S('what', 'What a firewall does', [
      'A firewall allows or denies network traffic going into or out of a network.',
      'Think of it as a security checkpoint. It inspects each piece of traffic and checks it against its rules.',
      'Good traffic goes through. Traffic that breaks the rules is blocked.',
      'A firewall can be software on a device, a dedicated box, or built into a router.'
    ], FWNET({pk: [{f: 'net', t: 'srv', via: ['fw'], at: 2, l: 'web ✓', c: 'ok', dur: 2400}, {f: 'net', t: 'fw', at: 2, l: 'attack', c: 'bad', stop: .9, d: 1200, dur: 1600}]})),
    S('stateless', 'Stateless firewalls', [
      'The simplest kind is a stateless firewall.',
      'It looks only at each packet\'s header: the source IP address, the destination IP address, the port number and the protocol.',
      'It checks every packet on its own, with no memory of earlier packets. That makes it fast and efficient, but it has less context.',
      'For example, a rule might allow port 80 for web traffic, and deny port 23, which is Telnet.'
    ], FWNET({nodes: [N('net', 'cloud', 90, 225, 'Internet'), N('fw', 'fw', 470, 225, 'Stateless', {r: 40, s: 'reads headers only'}), N('in', 'pc', 670, 120, 'Employee'), N('srv', 'server', 670, 330, 'Web server')],
      notes: [{x: 280, y: 60, t: 'Allow port 80 · Deny port 23', at: 3, w: 290}],
      pk: [{f: 'net', t: 'srv', via: ['fw'], at: 3, l: 'port 80', c: 'ok', dur: 2400}, {f: 'net', t: 'fw', at: 3, l: 'port 23', c: 'bad', stop: .9, d: 1200, dur: 1600}, {f: 'net', t: 'fw', at: 1, till: 3, l: 'header?', c: 'n', n: 2}]})),
    S('stateful', 'Stateful firewalls', [
      'A stateful firewall is smarter. It tracks the state of active connections.',
      'When an employee inside sends a request to a website, the firewall writes that connection down.',
      'When the website replies, the firewall recognizes the reply as part of that conversation, and lets it in.',
      'But a packet from outside that isn\'t part of any conversation is blocked. That gives better security and smarter decisions. Most modern business firewalls are stateful.'
    ], FWNET({nodes: [N('net', 'web', 90, 225, 'Website'), N('fw', 'fw', 470, 225, 'Stateful', {r: 40, s: 'remembers connections'}), N('in', 'pc', 670, 120, 'Employee'), N('srv', 'server', 670, 330, 'Server'), N('x', 'attacker', 250, 365, 'Stranger', {c: 'bad', at: 3})],
      links: [['net', 'fw'], ['fw', 'in'], ['fw', 'srv'], ['x', 'fw', 'bad', 3]], notes: [{x: 470, y: 60, t: 'Table: Employee ↔ Website', at: 1, w: 260}],
      pk: [{f: 'in', t: 'net', via: ['fw'], at: 1, l: 'request', c: 'n', dur: 2200, gap: 2200}, {f: 'net', t: 'in', via: ['fw'], at: 2, l: 'reply ✓', c: 'ok', d: 2200, dur: 2200, gap: 2200}, {f: 'x', t: 'fw', at: 3, l: 'uninvited', c: 'bad', stop: .9}]})),
    S('ngfw', 'Next-generation firewalls', [
      'A next-generation firewall, an NGFW, does everything a stateful firewall does, and more.',
      'Deep packet inspection: it looks inside the contents of packets, not just the header.',
      'Application filtering: it can tell which app the traffic belongs to, like a web browser, file sharing, or video streaming.',
      'So an organization could allow web browsing but block peer-to-peer file sharing.',
      'It can also do intrusion prevention, stopping attacks it recognizes.'
    ], cards([{i: 'fw', t: 'Stateful inspection', s: 'Tracks connections', at: 0}, {i: 'scan', t: 'Deep packet inspection', s: 'Looks inside the contents', c: 'hi', at: 1}, {i: 'web', t: 'Application filtering', s: 'Allow browsing, block P2P', c: 'w', at: 2}, {i: 'shield', t: 'Intrusion prevention', s: 'Stops known attacks', c: 'ok', at: 4}], 2)),
    C('Which firewall can look inside packet contents and allow or block traffic by application, such as blocking peer-to-peer file sharing?', ['Stateless firewall', 'Stateful firewall', 'Next-generation firewall', 'A switch'], 2,
      'Deep packet inspection and application filtering are features of a next-generation firewall.', 'ngfw'),
    S('acl', 'Access control lists', [
      'A firewall\'s rules are kept in an access control list, an ACL.',
      'Each rule says what traffic to match, and whether to allow or deny it.',
      'Rules can apply to inbound traffic, coming into the network, or outbound traffic, leaving it.'
    ], {v: 'table', title: 'An ACL', cols: ['#', 'Action', 'Direction', 'Protocol', 'Port', 'Source'], w: [.4, .9, 1, .9, .7, 1.4], rows: [['1', 'ALLOW', 'inbound', 'TCP', '443', 'ALL'], ['2', 'DENY', 'inbound', 'TCP', '23', 'ALL'], ['3', 'ALLOW', 'outbound', 'TCP', '80', 'ALL'], ['4', 'DENY', 'any', 'any', 'any', 'ALL']], at: [1, 1, 2, 2]}),
    S('order', 'Top to bottom: the first match wins', [
      'Here is the most important idea. The firewall checks the rules in order, from top to bottom.',
      'A packet arrives for port 23. Rule 1 is about port 443, so no match. The firewall moves on.',
      'Rule 2 matches: deny port 23. The firewall blocks the packet and stops checking.',
      'The first rule that matches is the one that runs. So the order of the rules really matters.'
    ], {v: 'table', title: 'Packet: inbound TCP port 23', cols: ['#', 'Rule', 'Result'], w: [.4, 2.2, 1.2], rows: [['1', 'ALLOW inbound TCP 443 from ALL', 'no match, next'], ['2', 'DENY inbound TCP 23 from ALL', 'MATCH: blocked'], ['3', 'ALLOW outbound TCP 80 from ALL', 'never checked'], ['4', 'DENY everything else', 'never checked']], at: [0, 0, 0, 0], rowfx: [{row: 0, at: 1, c: 'hi'}, {row: 1, at: 2, c: 'bad'}]}),
    S('anatomy', 'Reading a rule', [
      'Let\'s read one rule: allow inbound TCP port 22 from all.',
      'The action is allow. The direction is inbound. The protocol is TCP. The port is 22, which is used for SSH. And the source is all, meaning any IP address.',
      'Another example: deny inbound TCP port 80 from 192.168.1.0/24. That blocks web traffic coming from every device in the 192.168.1 network.'
    ], {v: 'stack', title: 'ALLOW inbound TCP port 22 from ALL', rows: [{t: 'Action: ALLOW', c: 'ok', at: 1}, {t: 'Direction: inbound', at: 1}, {t: 'Protocol: TCP', at: 1}, {t: 'Port: 22', s: 'SSH, secure remote login', c: 'hi', at: 1}, {t: 'Source: ALL', s: 'any IP address', c: 'w', at: 1}]}),
    S('broad', 'Why order matters: a broad rule first', [
      'Imagine rule 1 says allow TCP port 80 from anywhere, and rule 2 says deny everything from the network 203.0.113.0/24.',
      'A web request arrives from 203.0.113.50.',
      'Rule 1 matches first, so the traffic is allowed. Rule 2 never gets a chance.',
      'The fix is to put specific deny rules above broad allow rules.'
    ], {v: 'table', title: 'Packet: TCP port 80 from 203.0.113.50', cols: ['#', 'Rule', 'Result'], w: [.4, 2.4, 1.2], rows: [['1', 'ALLOW TCP 80 from ALL', 'MATCH: allowed!'], ['2', 'DENY all from 203.0.113.0/24', 'never reached']], at: [0, 0], rowfx: [{row: 0, at: 2, c: 'bad'}]}),
    C('Rule 1: ALLOW TCP 80 from ALL. Rule 2: DENY all traffic from 203.0.113.0/24. A web request on port 80 arrives from 203.0.113.50. What happens?', ['It is allowed, because rule 1 matches first', 'It is denied, because rule 2 is more specific', 'It is denied, because deny always wins', 'Neither rule applies'], 0,
      'Rules are checked top to bottom and the first match wins. Rule 1 matches, so it is allowed.', 'broad'),
    S('iptables', 'Firewall rules in Linux: iptables', [
      'In Linux, iptables rules work like firewall ACL rules.',
      'Rules live in chains. INPUT controls traffic coming in, OUTPUT controls traffic going out, and FORWARD controls traffic just passing through.',
      'Here is a command: sudo iptables dash A INPUT, dash p tcp, dash dash dport 8080, dash j DROP.',
      'Dash A INPUT adds a rule to the incoming chain. Dash p tcp means TCP traffic. Dash dash dport 8080 targets destination port 8080. And dash j DROP silently drops the packets.',
      'So it blocks incoming TCP traffic on port 8080. To see all rules, use iptables dash L.'
    ], {v: 'stack', title: 'sudo iptables -A INPUT -p tcp --dport 8080 -j DROP', rows: [{t: '-A INPUT', s: 'Add a rule to the incoming chain', c: 'hi', at: 3}, {t: '-p tcp', s: 'Match TCP traffic', at: 3}, {t: '--dport 8080', s: 'Destination port 8080', c: 'w', at: 3}, {t: '-j DROP', s: 'Silently drop it', c: 'bad', at: 3}]}),
    C('What does sudo iptables -A INPUT -p tcp --dport 8080 -j DROP do?', ['Blocks incoming TCP traffic on port 8080', 'Allows all traffic on port 8080', 'Blocks outgoing traffic on every port', 'Deletes the rule for port 8080'], 0,
      'Dash A INPUT adds an incoming rule, and dash j DROP drops TCP packets to port 8080.', 'iptables'),
    S('place', 'Where to put firewalls', [
      'Firewalls work best in the right places.',
      'Put one at every boundary where data enters or leaves the organization. These are called ingress and egress points. That firewall blocks suspicious connections and watches what goes in and out.',
      'Also put firewalls between segments, so you control which systems can talk to each other. Guests, for example, can be kept away from company servers.',
      'Each firewall can have different rules. The database firewall might allow only a few connections, while the web server firewall lets the public in. Together they create layers of protection.'
    ], net({zones: [{x: 250, y: 30, w: 250, h: 180, l: 'GUEST WI-FI', c: 'z1', at: 2}, {x: 250, y: 240, w: 250, h: 180, l: 'STAFF', c: 'z2', at: 2}, {x: 600, y: 30, w: 185, h: 390, l: 'DATABASE', c: 'z4', at: 3}],
      nodes: [N('net', 'cloud', 70, 225, 'Internet'), N('fw', 'fw', 190, 225, 'Edge firewall', {at: 1, c: 'ok'}), N('g', 'phone', 375, 130, 'Guest'), N('s', 'pc', 375, 330, 'Staff PC'), N('fw2', 'fw', 560, 225, 'Inner firewall', {at: 3, c: 'ok'}), N('db', 'db', 700, 225, 'Records')],
      links: [['net', 'fw'], ['fw', 'g'], ['fw', 's'], ['g', 'fw2'], ['s', 'fw2'], ['fw2', 'db']],
      pk: [{f: 's', t: 'db', via: ['fw2'], at: 3, l: 'allowed', c: 'ok', dur: 2000}, {f: 'g', t: 'fw2', at: 2, l: 'guest', c: 'bad', stop: .9, dur: 1800}]}))
  ],
  test: [
    T('Why do organizations divide networks into segments?', ['To eliminate the need for firewalls', 'To let different parts of the network have different protections', 'To increase internet speed', 'To reduce the number of devices'], 1, 'Segments can each have rules that fit what they hold.', 'place'),
    T('What is the main purpose of firewalls between network segments?', ['To reduce electricity use', 'To control which systems can communicate with each other', 'To stop users reaching the internet', 'To add storage'], 1, 'Firewalls between segments decide which systems may talk.', 'place'),
    T('Where should a firewall go to protect an organization from malicious internet traffic?', ['Between the internal network and the public internet', 'Inside each printer', 'Between two printers', 'Inside a database server'], 0, 'The edge firewall sits at the ingress and egress point.', 'place'),
    T('How do firewalls between segments improve security?', ['They stop attackers moving easily between parts of the network', 'They let all traffic through faster', 'They remove the need for encryption', 'They let outsiders reach internal databases'], 0, 'They block lateral movement between segments.', 'place'),
    T('A stateless firewall decides about each packet using what?', ['Only header information such as IP addresses, port and protocol', 'The full history of the connection', 'The application inside the packet', 'The user\'s password'], 0, 'Stateless firewalls read headers and check each packet alone.', 'stateless'),
    T('An employee requests a web page, and the firewall lets the reply in because it belongs to that connection. Which firewall type does this?', ['Stateless', 'Stateful', 'Beacon', 'Port security'], 1, 'Tracking connections and allowing matching replies is stateful filtering.', 'stateful'),
    T('In what order does a firewall check ACL rules?', ['Bottom to top', 'Top to bottom, and the first match wins', 'Most specific rule first, wherever it is', 'Randomly'], 1, 'Rules are checked in order; the first matching rule is applied.', 'order'),
    T('In the rule "ALLOW inbound TCP port 22 from ALL", what does ALL mean?', ['All ports', 'Any source IP address', 'All protocols', 'All directions'], 1, 'The source ALL means traffic from any IP address.', 'anatomy')
  ],
  testN: 10
});

/* =====================================================================================
   7. DETECTION TOOLS (3.5.A–D)
   ===================================================================================== */
lesson({
  id: 'u3-detect', title: 'Detection tools', sub: 'Logs, NIDS, NIPS, SIEM, AI thresholds, signature vs anomaly, false positives', bank: bankFor('3.5'), bankRef: 'evaluate',
  slides: [
    S('logs', 'Everything leaves a record', [
      'Every device on a network records what happens, in log files.',
      'Routers, switches, firewalls, servers and computers all keep logs.',
      'Logs record login attempts, connections between devices, traffic patterns and system errors.',
      'Security tools read these logs, looking for signs of an attack.'
    ], cards([{i: 'router', t: 'Routers & switches', at: 1}, {i: 'fw', t: 'Firewalls', at: 1}, {i: 'server', t: 'Servers', at: 1}, {i: 'doc', t: 'Logins · connections · traffic · errors', c: 'hi', at: 2}], 2)),
    S('nids', 'NIDS: detect and alert', [
      'A network intrusion detection system, a NIDS, watches the data flowing across the network.',
      'It compares the traffic to known attack patterns, or to unusual behavior.',
      'If something looks like an attack, it sends an alert, so a security analyst can investigate.',
      'But a NIDS only detects. It does not stop the attack by itself. For example, it might alert on many failed logins from one IP address.'
    ], net({nodes: [N('x', 'attacker', 90, 225, 'Attacker', {c: 'bad'}), N('sw', 'sw', 380, 225, 'Network'), N('srv', 'server', 690, 225, 'Server'), N('ids', 'scan', 380, 345, 'NIDS', {s: 'watches a copy', c: 'hi'}), N('an', 'user', 690, 345, 'Analyst', {at: 2})],
      links: [['x', 'sw'], ['sw', 'srv'], ['sw', 'ids', 'wl'], ['ids', 'an', '', 2]], fx: [{id: 'ids', at: 2, c: 'bad'}],
      pk: [{f: 'x', t: 'srv', via: ['sw'], at: 0, l: 'failed login', c: 'bad', n: 3, dur: 2600}, {f: 'sw', t: 'ids', at: 1, l: 'copy', c: 'w', n: 2, dur: 1400}, {f: 'ids', t: 'an', at: 2, l: 'ALERT', c: 'bad', dur: 1600}]})),
    S('nips', 'NIPS: detect and stop', [
      'A network intrusion prevention system, a NIPS, analyzes traffic the same way.',
      'But it can also act. It can block an IP or MAC address, close network ports, reject certain protocols, or stop suspicious traffic.',
      'Because it steps in, it keeps an attack from continuing.'
    ], net({nodes: [N('x', 'attacker', 90, 225, 'Attacker', {c: 'bad'}), N('ips', 'shield', 380, 225, 'NIPS', {s: 'in the path', c: 'ok', r: 40}), N('srv', 'server', 690, 225, 'Server')],
      links: [['x', 'ips'], ['ips', 'srv']], pk: [{f: 'x', t: 'srv', via: ['ips'], at: 0, till: 1, l: 'attack', c: 'bad', dur: 2200}, {f: 'x', t: 'ips', at: 1, l: 'attack', c: 'bad', stop: .9, n: 2}],
      notes: [{x: 380, y: 80, t: 'Block IP · close port · reject protocol', at: 1, w: 380}]})),
    C('What is the key difference between a NIDS and a NIPS?', ['A NIDS generates alerts, while a NIPS can take action to stop an attack', 'A NIPS only works on Wi-Fi', 'A NIDS blocks traffic, while a NIPS only logs it', 'There is no difference'], 0,
      'Detection systems alert people. Prevention systems can block traffic automatically.', 'nips'),
    S('siem', 'SIEM: connecting the dots', [
      'Big organizations collect security data from many places at once.',
      'A SIEM, security information and event management system, gathers logs from firewalls, from NIDS and NIPS, from devices and from applications.',
      'It analyzes all of it together to find patterns that one source alone would miss, like signs of a coordinated attack.',
      'Then it raises an alert. Analysts decide whether it is a real threat, and resolve it or escalate it.'
    ], net({nodes: [N('fw', 'fw', 100, 80, 'Firewall'), N('ids', 'scan', 100, 225, 'NIDS / NIPS'), N('srv', 'server', 100, 370, 'Server logs'), N('siem', 'ai', 400, 225, 'SIEM', {r: 44, c: 'hi', s: 'finds the pattern'}), N('an', 'user', 690, 225, 'Analyst', {at: 3})],
      links: [['fw', 'siem'], ['ids', 'siem'], ['srv', 'siem'], ['siem', 'an', '', 3]],
      pk: [{f: 'fw', t: 'siem', at: 1, l: 'log', c: 'n', n: 2}, {f: 'ids', t: 'siem', at: 1, l: 'log', c: 'n', n: 2, d: 300}, {f: 'srv', t: 'siem', at: 1, l: 'log', c: 'n', n: 2, d: 600}, {f: 'siem', t: 'an', at: 3, l: 'ALERT', c: 'bad'}]})),
    C('A security platform collects logs from firewalls, servers and IDS systems, spots a pattern that suggests a coordinated attack, and alerts the team. Which tool is this?', ['NIDS', 'NIPS', 'SIEM', 'Wireshark'], 2,
      'Collecting and correlating logs from many sources is what a SIEM does.', 'siem'),
    S('ai', 'AI for threat detection', [
      'A medium-sized organization can produce millions of log entries every day. No team of people can read them all.',
      'So organizations use artificial intelligence.',
      'AI can process huge amounts of log data, spot unusual patterns, and classify activity as normal or possibly malicious, much faster than humans.'
    ], cards([{i: 'doc', t: 'Millions of logs a day', s: 'Too many for people', c: 'w', at: 0}, {i: 'ai', t: 'AI reads them all', s: 'Spots patterns, classifies activity', c: 'hi', at: 2}], 2)),
    S('prob', 'Probability and the alert threshold', [
      'AI usually doesn\'t say simply safe or malicious. It estimates how likely the activity is to be malicious.',
      'An unusual login time might score 35 percent. Repeated failed logins, 65 percent. A connection to a known malicious IP address, 95 percent.',
      'The team sets a threshold. Here, anything at 70 percent or higher raises an alert.',
      'So only the known malicious IP sets off the alarm.'
    ], {v: 'bars', thr: 70, thrAt: 2, items: [{t: 'Unusual login time', p: 35, at: 1}, {t: 'Repeated failed logins', p: 65, at: 1}, {t: 'Known malicious IP', p: 95, at: 1}]}),
    S('thresh', 'Choosing the threshold', [
      'Choosing the threshold is a balancing act.',
      'If it is too high, real attacks might not trigger an alert.',
      'If it is too low, the team gets flooded with alerts, including false alarms.',
      'The goal is to catch real threats without burying the analysts.'
    ], cards([{t: 'Threshold too high', s: 'Real attacks slip through', c: 'bad', at: 1}, {t: 'Threshold too low', s: 'Too many alerts, many false alarms', c: 'w', at: 2}], 2)),
    C('An AI system decides one connection has an 82 percent chance of being malicious. The alert threshold is 70 percent. What will most likely happen?', ['The system generates an alert for analysts to review', 'Nothing, because 82 is below the threshold', 'The system deletes the logs', 'The network shuts down'], 0,
      '82 percent is above the 70 percent threshold, so it triggers an alert.', 'prob'),
    S('sig', 'Signature-based detection', [
      'There are two main ways to decide whether traffic is malicious.',
      'Signature-based detection compares the traffic to a database of known indicators of compromise, called signatures. A signature describes a known attack, like a specific malware pattern.',
      'If the traffic matches a signature, it raises an alert.',
      'It is fast, handles lots of traffic, and gives very few false alarms. But it can\'t catch brand-new attacks, and its database must be updated constantly.'
    ], {v: 'table', cols: ['Signature-based', ''], w: [1.2, 2.4], rows: [['How', 'Match traffic to known attack signatures'], ['Good at', 'Fast, efficient, very few false alarms'], ['Weak at', 'Can\'t detect new, unknown attacks'], ['Needs', 'A signature database updated regularly']], at: [1, 3, 3, 3], rowfx: [{row: 1, at: 3, c: 'ok'}, {row: 2, at: 3, c: 'bad'}]}),
    S('anom', 'Anomaly-based detection', [
      'Anomaly-based detection works differently. First it records what normal traffic looks like, while the system is known to be safe. That is the baseline.',
      'Then it watches for anything outside the normal range, like a sudden spike in traffic, logins at strange times, or unusual data transfers.',
      'Its big advantage: it can catch new, unknown attacks.',
      'But it needs traffic that is fairly consistent, and it produces more false alarms.'
    ], {v: 'chart', band: 0, spike: 13, spikeLabel: 'Anomaly!', spikeLabelAt: 1}),
    S('hybrid', 'Hybrid detection', [
      'Hybrid detection combines both.',
      'Signatures catch the known attacks, and anomaly detection catches the unusual or unknown ones.',
      'It is used where data is sensitive or critical, and fast detection really matters.',
      'The downside: it costs the most, needs more computing power and staff, and produces more alerts to investigate.'
    ], cards([{t: 'Signature', s: 'Known attacks', c: 'hi', at: 1}, {t: '+', at: 1}, {t: 'Anomaly', s: 'Unknown attacks', c: 'w', at: 1}, {t: 'Hybrid', s: 'Both · most expensive', c: 'ok', at: 2}], 4)),
    S('choose', 'Which method fits which network?', [
      'Teams choose a method based on the network.',
      'Very high traffic volume? Signature-based, because it is fast.',
      'Consistent, predictable traffic? Anomaly-based works well, because the unusual stands out.',
      'Very sensitive data? Hybrid, for the strongest detection.',
      'Expecting new, never-seen attacks? Anomaly-based, since signatures can\'t catch what has no signature yet.'
    ], {v: 'table', cols: ['If the network has…', 'Choose'], w: [2, 1.3], rows: [['Very high traffic volume', 'Signature-based'], ['Consistent traffic patterns', 'Anomaly-based'], ['Highly sensitive data', 'Hybrid'], ['Likely new or unknown attacks', 'Anomaly-based']], at: [1, 2, 3, 4]}),
    S('evaluate', 'Judging a detection method', [
      'Finally, teams weigh the impact.',
      'Speed: signature-based is usually fastest. Cost: signature-based is cheapest, anomaly costs more, and hybrid costs the most.',
      'A false positive is when normal activity is flagged as malicious. Too many, and analysts get alert fatigue and start taking alerts less seriously. Signature-based has very few.',
      'A false negative is when a real attack is missed. That is dangerous. Signature-based misses new attacks, while anomaly and hybrid are better at catching them.'
    ], {v: 'table', cols: ['', 'Signature', 'Anomaly', 'Hybrid'], w: [1.3, 1, 1, 1], rows: [['Speed', 'Fastest', 'Slower', 'Slower'], ['Cost', 'Lowest', 'Higher', 'Highest'], ['False positives', 'Very few', 'More', 'More alerts'], ['Misses new attacks?', 'Yes', 'Less likely', 'Less likely']], at: [1, 1, 2, 3]}),
    C('Which detection method is likely to produce the fewest false positives?', ['Signature-based detection', 'Anomaly-based detection', 'Hybrid detection'], 0,
      'Signature matching only fires on known attack patterns, so it rarely flags normal activity.', 'evaluate')
  ],
  test: [
    T('A security system detects many failed login attempts from one IP address and sends an alert to the team. Which tool is most likely responsible?', ['NIDS', 'NIPS', 'SIEM', 'A switch'], 0, 'A NIDS detects and alerts without blocking.', 'nids'),
    T('A monitoring system detects suspicious traffic and automatically blocks the attacker\'s IP address. Which tool is this?', ['NIDS', 'NIPS', 'SIEM', 'Wireshark'], 1, 'Taking action to block is what a NIPS does.', 'nips'),
    T('Which detection method is the most expensive?', ['Signature-based', 'Anomaly-based', 'Hybrid'], 2, 'Hybrid combines both methods, so it needs the most hardware and staff.', 'evaluate'),
    T('Why do organizations use AI for threat detection?', ['AI can analyze very large amounts of network data faster than humans', 'AI never makes mistakes', 'AI replaces firewalls', 'AI makes logs smaller'], 0, 'Millions of daily log entries are too many for people to read.', 'ai'),
    T('A detection system fails to notice a real attack. What is this called?', ['A false positive', 'A false negative', 'A baseline', 'A signature'], 1, 'Missing a real attack is a false negative.', 'evaluate'),
    T('What problem happens when a system raises too many false positives?', ['Alert fatigue: analysts start taking alerts less seriously', 'The network gets faster', 'Signatures stop updating', 'Attackers are blocked automatically'], 0, 'Constant false alarms wear analysts down.', 'evaluate'),
    T('Anomaly-based detection compares activity to what?', ['A database of known malware', 'A baseline of normal activity', 'The firewall\'s ACL', 'The DNS server'], 1, 'The baseline records normal traffic while the system is known to be safe.', 'anom'),
    T('A network handles a very high volume of traffic. Which detection method suits it best?', ['Signature-based', 'Anomaly-based', 'None'], 0, 'Signature-based processes large volumes quickly.', 'choose')
  ],
  testN: 10
});

/* =====================================================================================
   8. FINDING ATTACKS IN THE LOGS (3.5.E)
   ===================================================================================== */
lesson({
  id: 'u3-logs', title: 'Finding attacks in the logs', sub: 'Evil twin, jamming, ARP, MAC flooding, DNS, Smurf: the clues each one leaves', bank: bankFor('3.5'), bankRef: 'rulebook',
  slides: [
    S('ioc', 'Indicators of compromise', [
      'Every attack leaves clues. Security analysts read log files and packet captures to find them.',
      'A clue that suggests an attack is called an indicator of compromise, or IoC.',
      'Clues can show up in source and destination IP addresses, in ports, and in protocols.',
      'Let\'s learn the clue each attack leaves behind.'
    ], cards([{i: 'doc', t: 'Log files', at: 0}, {i: 'scan', t: 'Packet captures', at: 0}, {i: 'bell', t: 'IoC = evidence of an attack', c: 'bad', at: 1}], 3)),
    S('eviltwin', 'Evil-twin attack', [
      'In an evil-twin attack, the attacker sets up a fake access point that imitates the real one.',
      'The real school network is called SchoolWifi. The fake one is called School dash WiFi. Almost the same.',
      'If people connect to the fake one, the attacker can intercept everything they send.',
      'To catch it, scan for suspicious or duplicate network names, called SSIDs, compare them with the known real networks, and use signal triangulation to find where the fake access point physically is.'
    ], net({nodes: [N('real', 'ap', 200, 120, 'SchoolWifi', {c: 'ok', s: 'real'}), N('fake', 'ap', 600, 120, 'School-WiFi', {c: 'bad', s: 'fake twin', at: 1}), N('u', 'laptop', 400, 330, 'Student')],
      links: [['real', 'u', 'wl'], ['fake', 'u', 'wl bad', 2]], pk: [{f: 'u', t: 'fake', at: 2, l: 'password', c: 'bad', n: 2}], notes: [{x: 400, y: 40, t: 'Clue: a duplicate or look-alike SSID', at: 3, w: 360}]})),
    S('jam', 'Jamming attack', [
      'A jamming attack floods the wireless frequency with electromagnetic noise.',
      'Devices in that area can no longer connect to the Wi-Fi.',
      'The clues: lots of wireless devices suddenly can\'t connect, and scanners show unusual electromagnetic noise in the wireless range.'
    ], net({nodes: [N('ap', 'ap', 400, 110, 'Access point'), N('a', 'laptop', 150, 330, ''), N('b', 'phone', 400, 360, ''), N('c', 'laptop', 650, 330, ''), N('j', 'wave', 400, 240, 'Jammer', {c: 'bad', anim: 'shake', r: 30})],
      links: [['ap', 'a', 'wl'], ['ap', 'b', 'wl'], ['ap', 'c', 'wl']], fx: [{id: 'a', at: 1, c: 'bad'}, {id: 'b', at: 1, c: 'bad'}, {id: 'c', at: 1, c: 'bad'}],
      notes: [{x: 400, y: 30, t: 'Clue: mass Wi-Fi failures + high RF noise', at: 2, w: 400}]})),
    S('arpclue', 'Clue for ARP poisoning', [
      'Remember, in ARP poisoning the attacker claims someone else\'s IP address.',
      'So the clue is ARP replies that match the same IP address to different MAC addresses.',
      'Analysts watch for unusual ARP messages, duplicate MAC addresses in ARP packets, and they check the ARP table on the default gateway.'
    ], {v: 'table', title: 'ARP replies in the log', cols: ['Time', 'IP address', 'Is at MAC'], w: [.8, 1.4, 1.6], rows: [['10:01', '10.0.0.5', 'AA:AA:AA:11:22:33'], ['10:02', '10.0.0.8', 'BB:BB:BB:44:55:66'], ['10:03', '10.0.0.5', 'EE:EE:EE:77:88:99']], at: [0, 0, 1], rowfx: [{row: 0, at: 1, c: 'hi'}, {row: 2, at: 1, c: 'bad'}]}),
    S('macclue', 'Clue for MAC flooding', [
      'MAC flooding overwhelms a switch with frames from thousands of fake MAC addresses.',
      'The clues: a sudden surge of Ethernet frames, and a switch MAC address table holding an unusually huge number of addresses, appearing in a short time.'
    ], {v: 'bars', items: [{t: 'Normal MAC table', p: 6, lab: '40', at: 0}, {t: '10:05', p: 22, lab: '2,000', at: 1}, {t: '10:06', p: 58, lab: '9,000', bad: 1, at: 1}, {t: '10:07', p: 100, lab: '16,000', bad: 1, at: 1}]}),
    S('dnsclue', 'Clue for DNS poisoning', [
      'DNS poisoning can be hard to spot.',
      'One clue is an unexpected drop in traffic to a company\'s website, even though nothing is broken.',
      'Visitors are being sent somewhere else. So the team checks whether the DNS records have been changed.'
    ], cards([{i: 'web', t: 'Website traffic suddenly drops', s: 'No outage reported', c: 'w', at: 1}, {i: 'server', t: 'Check the DNS records', s: 'Were they altered?', c: 'bad', at: 2}], 2)),
    S('smurfclue', 'Clue for a Smurf attack', [
      'A Smurf attack floods a network with ICMP traffic.',
      'The clue is a sudden jump in ICMP requests sent to a broadcast address, with many devices answering at once.'
    ], {v: 'chart', band: 0, spike: 12, spikeLabel: 'ICMP to broadcast', spikeLabelAt: 1, ylab: 'ICMP REQUESTS'}),
    S('netioc', 'More network clues', [
      'Some other common network clues are worth knowing.',
      'Connections to known malicious IP addresses.',
      'Network scans nobody authorized.',
      'Unusual spikes, or slowdowns, in traffic.',
      'And mismatched ports and apps, like web traffic showing up on a port that isn\'t used for the web.'
    ], cards([{i: 'attacker', t: 'Known malicious IPs', c: 'bad', at: 1}, {i: 'scan', t: 'Unauthorized scans', c: 'w', at: 2}, {i: 'wave', t: 'Spikes or slowdowns', c: 'w', at: 3}, {i: 'web', t: 'Port does not match app', c: 'hi', at: 4}], 2)),
    S('rulebook', 'The rulebook: clue to attack', [
      'Here is the rulebook from your notes. Learn it, and the log questions become easy.',
      'Same IP mapped to different MACs: ARP poisoning. Thousands of new MACs on a switch: MAC flooding.',
      'ICMP spikes to a broadcast address: Smurf. Unexpected DNS behavior or a website traffic drop: DNS poisoning.',
      'A look-alike network name: evil twin. High radio noise and mass Wi-Fi failures: jamming.'
    ], {v: 'table', cols: ['Clue in the logs', 'Attack'], w: [2.2, 1.2], rows: [['Same IP, different MAC addresses', 'ARP poisoning'], ['Thousands of new MACs on a switch', 'MAC flooding'], ['ICMP spike to broadcast address', 'Smurf attack'], ['Unexpected DNS behavior, traffic drop', 'DNS poisoning'], ['Look-alike SSID nearby', 'Evil twin'], ['High RF noise + mass Wi-Fi failures', 'Jamming']], at: [1, 1, 2, 2, 3, 3]}),
    C('Wireless monitoring finds a new network called Office_WiFi_Free broadcasting near the building. The real network is Office_WiFi. Which attack is most likely?', ['Evil-twin attack', 'Jamming attack', 'MAC flooding', 'Smurf attack'], 0,
      'A look-alike network name near the building is the classic evil-twin clue.', 'eviltwin'),
    C('Everyone on one floor suddenly can\'t connect to Wi-Fi, and monitoring shows very high electromagnetic noise in the wireless range. Which attack is this?', ['DNS poisoning', 'Jamming attack', 'ARP poisoning', 'Evil-twin attack'], 1,
      'Radio noise plus mass connection failures points to jamming.', 'jam')
  ],
  test: [
    T('A switch suddenly records thousands of new MAC addresses in its table within a short time. Which attack is most likely?', ['MAC flooding', 'DNS poisoning', 'Jamming', 'Evil twin'], 0, 'A huge burst of new MACs is the MAC flooding clue.', 'macclue'),
    T('Monitoring tools detect a large spike in ICMP requests sent to the network\'s broadcast address, and many devices respond at once. Which attack is this?', ['ARP poisoning', 'Smurf attack', 'Evil twin', 'DNS poisoning'], 1, 'ICMP to a broadcast address with mass replies is a Smurf attack.', 'smurfclue'),
    T('Traffic to a company\'s website suddenly drops, with no outage reported, and analysts begin reviewing the DNS records. Which attack is most likely?', ['DNS poisoning', 'MAC flooding', 'Jamming', 'Smurf attack'], 0, 'Visitors are probably being redirected by altered DNS records.', 'dnsclue'),
    T('Monitoring detects several ARP responses that link the same IP address to different MAC addresses. Which attack is this?', ['ARP poisoning', 'Evil twin', 'Smurf attack', 'Jamming'], 0, 'Same IP, different MACs is the ARP poisoning clue.', 'arpclue'),
    T('How can a security team find where a fake access point physically is?', ['Signal triangulation', 'Turning off DNS', 'Adding more VLANs', 'Deleting the logs'], 0, 'Triangulating the signal locates the source of the access point.', 'eviltwin'),
    T('Web traffic is showing up on a port that is not normally used for the web. What is this an example of?', ['A network indicator of compromise', 'Normal traffic', 'A baseline', 'Port security'], 0, 'Mismatched port and application traffic is a network IoC.', 'netioc'),
    T('What is an indicator of compromise?', ['A piece of evidence that suggests a system or network was attacked', 'A type of firewall', 'A Wi-Fi password', 'A backup cable'], 0, 'IoCs are clues found in logs, traffic or device activity.', 'ioc')
  ],
  testN: 10
});

window.LISTEN = {unit: 'Unit 3: Securing Networks', unitTestN: 20, lessons: LESSONS};
window.LISTEN_ADD = {lesson, N, S, C, T, bankFor, net, cards, LESSONS};
})();
