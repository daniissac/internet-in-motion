import assert from "node:assert/strict";
import test from "node:test";
import { calculateJourney, payloadMegabits } from "../simulation.js";

const defaults = {
  dnsCached: false,
  pathFailure: false,
  transport: "tcp",
  latency: 40,
  bandwidth: 50,
  loss: 0,
  jitter: 0,
  routeRecovery: 600,
};

function eventLabels(result) {
  return result.events.map(([, label]) => label);
}

test("payload matches the 800 KB teaching model", () => {
  assert.equal(payloadMegabits, 6.4);
});

test("default TCP journey counts DNS, two-RTT setup, request, and transfer", () => {
  const result = calculateJourney(defaults);
  assert.equal(result.dns, 40);
  assert.equal(result.pathRecovery, 0);
  assert.equal(result.transportSetup, 80);
  assert.equal(result.request, 40);
  assert.equal(result.transfer, 128);
  assert.equal(result.lossPenalty, 0);
  assert.equal(result.jitter, 0);
  assert.equal(result.total, 288);
  assert.equal(result.outcome, "Modeled response transferred on the available path");
  assert.deepEqual(eventLabels(result), [
    "Navigation started",
    "DNS query sent",
    "DNS answer received",
    "Destination path available",
    "TCP and TLS setup started",
    "Secure connection ready",
    "HTTP request sent",
    "First response data arrives",
    "Response data transferring",
    "Network model complete",
  ]);
  assert.equal(result.events.at(-1)[0], 288);
});

test("cached DNS skips the resolver round trip", () => {
  const result = calculateJourney({ ...defaults, dnsCached: true });
  assert.equal(result.dns, 0);
  assert.equal(result.total, 248);
  assert.ok(eventLabels(result).includes("Cached DNS answer used"));
  assert.equal(eventLabels(result).includes("DNS query sent"), false);
});

test("QUIC setup uses one latency interval instead of two", () => {
  const result = calculateJourney({ ...defaults, transport: "quic" });
  assert.equal(result.transportSetup, 40);
  assert.equal(result.total, 248);
  assert.ok(eventLabels(result).includes("QUIC setup started"));
  assert.equal(result.events.find(([, label]) => label === "Secure connection ready")[2], "HTTP/3 can use the QUIC connection.");
});

test("path failure adds the selected recovery assumption", () => {
  const result = calculateJourney({ ...defaults, pathFailure: true, routeRecovery: 1200 });
  assert.equal(result.pathRecovery, 1200);
  assert.equal(result.total, 1488);
  assert.equal(result.outcome, "Modeled response transferred on an alternate path");
  assert.ok(eventLabels(result).includes("Path failure detected"));
  assert.match(result.events.find(([, label]) => label === "Alternate path selected")[2], /1,200 ms/);
});

test("loss adds an illustrative penalty without changing the base transfer", () => {
  const result = calculateJourney({ ...defaults, loss: 3 });
  const expectedPenalty = Math.ceil(128 * (0.03 / 0.97) + 40);
  assert.equal(result.transfer, 128);
  assert.equal(result.lossPenalty, expectedPenalty);
  assert.equal(result.total, 288 + expectedPenalty);
  assert.equal(result.outcome, "Modeled response transferred with a loss penalty");
  assert.ok(eventLabels(result).includes("Illustrative loss penalty"));
});

test("jitter is reported and does not change the modeled total", () => {
  const baseline = calculateJourney(defaults);
  const result = calculateJourney({ ...defaults, jitter: 60 });
  assert.equal(result.total, baseline.total);
  assert.equal(result.jitter, 60);
  assert.equal(result.outcome, "Modeled response transferred on the available path; packet delay also varies");
  assert.match(result.events.find(([, label]) => label === "Variable delay observed")[2], /60 ms/);
});

test("low bandwidth increases transfer time with ceiling rounding", () => {
  const result = calculateJourney({ ...defaults, bandwidth: 5 });
  assert.equal(result.transfer, 1280);
  assert.equal(result.total, 1440);
});

test("combined experiment conditions accumulate independently", () => {
  const result = calculateJourney({
    dnsCached: true,
    pathFailure: true,
    transport: "quic",
    latency: 200,
    bandwidth: 5,
    loss: 3,
    jitter: 60,
    routeRecovery: 600,
  });
  const transfer = Math.ceil((6.4 / 5) * 1000);
  const lossPenalty = Math.ceil(transfer * (0.03 / 0.97) + 200);
  assert.equal(result.dns, 0);
  assert.equal(result.pathRecovery, 600);
  assert.equal(result.transportSetup, 200);
  assert.equal(result.request, 200);
  assert.equal(result.transfer, transfer);
  assert.equal(result.lossPenalty, lossPenalty);
  assert.equal(result.total, 600 + 200 + 200 + transfer + lossPenalty);
  assert.equal(result.outcome, "Modeled response transferred on an alternate path with a loss penalty; packet delay also varies");
});
