import assert from "node:assert/strict";
import test from "node:test";
import { clampStepIndex, pageSteps, transportStories, visiblePageSteps } from "../chapters.js";

test("uncached journeys keep DNS query and answer stages", () => {
  const steps = visiblePageSteps(false);
  assert.equal(steps.length, 7);
  assert.deepEqual(steps.map((step) => step.short), [
    "Device", "DNS query", "DNS answer", "Connect", "Request", "Response", "Render",
  ]);
});

test("cached DNS removes only the DNS playback stages", () => {
  const steps = visiblePageSteps(true);
  assert.equal(steps.length, 5);
  assert.deepEqual(steps.map((step) => step.short), [
    "Device", "Connect", "Request", "Response", "Render",
  ]);
  assert.equal(steps.some((step) => step.dns), false);
  assert.equal(pageSteps.filter((step) => step.dns).length, 2);
});

test("step index stays inside the visible journey", () => {
  assert.equal(clampStepIndex(-3, 7), 0);
  assert.equal(clampStepIndex(0, 7), 0);
  assert.equal(clampStepIndex(6, 7), 6);
  assert.equal(clampStepIndex(9, 7), 6);
  assert.equal(clampStepIndex(6, 5), 4);
});

test("transport stories keep TCP and QUIC teaching lanes", () => {
  assert.equal(transportStories.tcp.lanes.length, 7);
  assert.equal(transportStories.quic.lanes.length, 5);
  assert.ok(transportStories.tcp.lanes.some(([label]) => label.includes("ServerHello + certificate")));
  assert.ok(transportStories.quic.events.some(([title]) => title === "Isolate loss"));
});
