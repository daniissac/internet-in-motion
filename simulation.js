export const payloadMegabits = 6.4;

export function calculateJourney(inputs) {
  const { dnsCached, pathFailure, transport, latency, bandwidth, loss, jitter, routeRecovery } = inputs;
  const dns = dnsCached ? 0 : latency;
  const pathRecovery = pathFailure ? routeRecovery : 0;
  const transportSetup = transport === "tcp" ? latency * 2 : latency;
  const request = latency;
  const transfer = Math.ceil((payloadMegabits / bandwidth) * 1000);
  const lossRate = loss / 100;
  const lossPenalty = loss === 0 ? 0 : Math.ceil(transfer * (lossRate / (1 - lossRate)) + latency);
  const total = dns + pathRecovery + transportSetup + request + transfer + lossPenalty;
  let elapsed = 0;
  const events = [[elapsed, "Navigation started", "The browser needs an IP address before it can start a new connection to the site."]];

  if (dnsCached) {
    events.push([elapsed, "Cached DNS answer used", "No DNS query is counted in this run."]);
  } else {
    events.push([elapsed, "DNS query sent", "The device asks its configured DNS resolver for the site’s IP address."]);
    elapsed += dns;
    events.push([elapsed, "DNS answer received", "The model counts one resolver round trip; real resolution and caching behavior can vary."]);
  }

  if (pathFailure) {
    events.push([elapsed, "Path failure detected", "The first modeled routed path cannot carry the connection."]);
    elapsed += pathRecovery;
    events.push([elapsed, "Alternate path selected", `The model uses your ${routeRecovery.toLocaleString()} ms route-recovery assumption.`]);
  } else {
    events.push([elapsed, "Destination path available", "Packets can proceed toward the server."]);
  }

  events.push([elapsed, transport === "tcp" ? "TCP and TLS setup started" : "QUIC setup started", "A new secure connection is modeled."]);
  elapsed += transportSetup;
  events.push([elapsed, "Secure connection ready", transport === "tcp" ? "HTTP can use the TCP connection." : "HTTP/3 can use the QUIC connection."]);
  events.push([elapsed, "HTTP request sent", "The browser asks for the document."]);
  elapsed += request;
  events.push([elapsed, "First response data arrives", "One request and response round trip completes."]);
  events.push([elapsed, "Response data transferring", "An 800 KB teaching payload crosses the available bandwidth."]);
  elapsed += transfer;

  if (lossPenalty > 0) {
    events.push([elapsed, "Illustrative loss penalty", "The model adds a teaching approximation; real loss recovery depends on the transport, congestion control, timing, and which data is lost."]);
    elapsed += lossPenalty;
    events.push([elapsed, "Reliable data recovered", "A reliable transport retransmits missing data when recovery is required."]);
  }
  if (jitter > 0) {
    events.push([elapsed, "Variable delay observed", `Jitter can vary individual packet delay by roughly ${jitter} ms in this scenario. It is reported but not added as a fixed total.`]);
  }
  events.push([elapsed, "Network model complete", "The response bytes are available to the browser; parsing and rendering time are not included."]);

  const baseOutcome = pathFailure
    ? loss > 0 ? "Modeled response transferred on an alternate path with a loss penalty" : "Modeled response transferred on an alternate path"
    : loss > 0 ? "Modeled response transferred with a loss penalty" : "Modeled response transferred on the available path";
  const outcome = jitter > 0 ? `${baseOutcome}; packet delay also varies` : baseOutcome;
  return { total, dns, pathRecovery, transportSetup, request, transfer, lossPenalty, jitter, outcome, events };
}
