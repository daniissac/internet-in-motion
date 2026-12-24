export const transportStories = {
  tcp: {
    title: "TCP connects, then TLS 1.3 secures it",
    summary: "This full new-connection example shows the messages required before normal HTTP application data.",
    lanes: [
      ["TCP · SYN", "SYN →", "forward", 0],
      ["TCP · SYN-ACK", "← SYN-ACK", "reverse", 550],
      ["TCP · final ACK", "ACK →", "forward", 1100],
      ["TLS · ClientHello", "HELLO →", "forward", 1650],
      ["TLS · ServerHello + certificate", "← SERVER TLS", "reverse", 2200],
      ["TLS · Client Finished", "FINISHED →", "forward", 2750],
      ["HTTP · Request", "GET →", "forward", 3300],
    ],
    events: [
      ["Connect", "SYN, SYN-ACK, and ACK establish TCP."],
      ["Secure", "The client sends ClientHello. The server returns ServerHello, certificate and authentication messages, then Finished; the client replies with Finished."],
      ["Request", "The browser can now send normal HTTP application data."],
    ],
  },
  quic: {
    title: "QUIC integrates transport and TLS 1.3 setup",
    summary: "This new 1-RTT connection completes its combined handshake before the normal HTTP/3 exchange.",
    lanes: [
      ["QUIC · Initial + ClientHello", "INITIAL →", "forward", 0],
      ["QUIC · Server handshake", "← HANDSHAKE", "reverse", 650],
      ["QUIC · Finished + request", "FINISHED + GET →", "forward", 1300],
      ["Stream A · HTML", "← HTML", "reverse", 1950],
      ["Stream B · Image", "← IMG", "reverse", 2050],
    ],
    events: [
      ["Connect + secure", "QUIC integrates TLS 1.3 into its transport handshake."],
      ["Request at 1-RTT", "After the server’s handshake response, the client completes the handshake and sends normal HTTP/3 data."],
      ["Isolate loss", "A delayed image stream need not stop the HTML stream."],
    ],
  },
};

export const pageSteps = [
  { short: "Device", title: "Enter the site name", where: "Your browser", copy: "The browser receives the name of the site you want to open.", why: "It needs to know which site you want." },
  { short: "DNS query", title: "Ask DNS for an address", where: "Browser to DNS resolver", copy: "With no usable cached answer, the device sends a DNS query to its configured resolver.", why: "A new site connection needs a destination IP address.", dns: true },
  { short: "DNS answer", title: "Receive the destination address", where: "DNS resolver to browser", copy: "The resolver returns an IP address that can be used to reach the site.", why: "Routers forward toward IP destinations, not the human-friendly name.", dns: true },
  { short: "Connect", title: "Create or reuse secure transport", where: "Browser to web server", copy: "TCP with TLS or QUIC handshake messages cross the local gateway and routed path.", why: "The browser needs protected transport before normal HTTP data." },
  { short: "Request", title: "Send the HTTP request", where: "Browser to web server", copy: "The browser asks for the page document. That request is carried in packets across the network.", why: "HTTP identifies the resource and describes what the browser wants." },
  { short: "Response", title: "Receive and process resources", where: "Web server to browser", copy: "The browser parses arriving data and can discover more CSS, JavaScript, images, fonts, and other resources.", why: "A real page is usually assembled from multiple responses." },
  { short: "Render", title: "Render progressively", where: "Inside the browser", copy: "The browser performs layout and painting as enough content becomes available.", why: "Useful content can appear before every resource has finished." },
];

export function visiblePageSteps(dnsCached) {
  return dnsCached ? pageSteps.filter((step) => !step.dns) : pageSteps;
}

export function clampStepIndex(nextIndex, stepCount) {
  return Math.max(0, Math.min(stepCount - 1, nextIndex));
}
