import { play, playAcross, reducedMotion, restartAnimation, teachingPause, motionTime, horizontalFrames } from "./animations.js";
import { pageSteps, transportStories, visiblePageSteps, clampStepIndex } from "./chapters.js";
import { addBreakdown, addEvent, byId, renderJourneyStageButtons, renderTransportStory } from "./dom.js";
import { calculateJourney } from "./simulation.js";

let overviewRun = 0;

async function playOverview() {
  const run = ++overviewRun;
  const track = document.querySelector(".route-line");
  const request = track.querySelector(".request-token");
  const response = track.querySelector(".response-token");
  const cached = byId("overview-dns-cached").checked;
  const status = byId("overview-status");

  if (cached) {
    status.textContent = "A usable DNS answer is cached, so the resolver side trip is skipped.";
  } else {
    status.textContent = "No cached answer: the browser sends a DNS query to its resolver.";
    await playAcross(document.querySelector(".overview-dns-query"), { duration: 760 }).finished.catch(() => {});
    if (run !== overviewRun) return;
    status.textContent = "The resolver returns an IP address. The browser now knows where to connect.";
    await playAcross(document.querySelector(".overview-dns-answer"), { reverse: true, duration: 760 }).finished.catch(() => {});
    if (run !== overviewRun) return;
  }

  const requestDistance = Math.max(0, track.clientWidth - request.offsetWidth / 2);
  status.textContent = "The browser sends an HTTP request across the gateway and routed internet path.";
  await play(request, [
    { opacity: 0, transform: "translate3d(-50%, -50%, 0)" },
    { opacity: 1, offset: .12 },
    { opacity: 1, offset: .88, transform: `translate3d(${requestDistance}px, -50%, 0)` },
    { opacity: 0, transform: `translate3d(${requestDistance}px, -50%, 0)` },
  ], { duration: reducedMotion.matches ? 1 : 1500 }).finished.catch(() => {});
  if (run !== overviewRun) return;

  const responseDistance = Math.max(0, track.clientWidth - response.offsetWidth / 2);
  status.textContent = "The server’s response travels back toward the browser.";
  await play(response, [
    { opacity: 0, transform: `translate3d(${responseDistance}px, -50%, 0)` },
    { opacity: 1, offset: .12 },
    { opacity: 1, offset: .88, transform: "translate3d(-50%, -50%, 0)" },
    { opacity: 0, transform: "translate3d(-50%, -50%, 0)" },
  ], { duration: reducedMotion.matches ? 1 : 1500 }).finished.catch(() => {});
  if (run === overviewRun) status.textContent = "Journey complete: name resolved, secure connection prepared, request sent, and response returned.";
}

async function sendNetworkExchange() {
  const route = document.querySelector(".hello-demo .mini-route");
  const nodes = route.querySelectorAll("b");
  const message = route.querySelector(".message");
  message.textContent = "REQUEST →";
  byId("hello-status").textContent = "The browser’s request is crossing the network toward the server…";
  await play(message, horizontalFrames(message, route, nodes[0], nodes[nodes.length - 1]), { duration: reducedMotion.matches ? 1 : 1200 }).finished.catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, teachingPause(350)));
  message.textContent = "← RESPONSE";
  byId("hello-status").textContent = "The server received the request and is sending a response back…";
  await play(message, horizontalFrames(message, route, nodes[0], nodes[nodes.length - 1], true), { duration: reducedMotion.matches ? 1 : 1200 }).finished.catch(() => {});
  byId("hello-status").textContent = "Exchange complete: the browser sent a request and received the server’s response.";
}

function setLocalMode(mode) {
  const route = document.querySelector(".local-route");
  const link = mode === "wifi"
    ? { label: "Wi-Fi radio", selected: "Wi-Fi selected. Radio waves carry the local frame to the access point in the gateway device." }
    : { label: "Ethernet cable", selected: "Ethernet selected. Electrical signals carry the local frame along the cable to the gateway." };
  route.dataset.link = mode;
  byId("local-medium-label").textContent = link.label;
  byId("connection-status").textContent = `${link.selected} Send data to continue toward the internet.`;
  return link;
}

function sendLocal() {
  const route = document.querySelector(".local-route");
  const mode = document.querySelector('[name="connection"]:checked').value;
  const link = setLocalMode(mode);
  const nodes = route.querySelectorAll("b");
  const packet = route.querySelector(".local-packet");
  const containerRect = route.getBoundingClientRect();
  const width = packet.getBoundingClientRect().width;
  const positions = [...nodes].map((node) => {
    const rect = node.getBoundingClientRect();
    return rect.left + rect.width / 2 - containerRect.left - width / 2;
  });
  byId("connection-status").textContent = mode === "wifi"
    ? "The frame is crossing the Wi-Fi radio link to the gateway…"
    : "The frame is crossing the Ethernet cable to the gateway…";
  const animation = play(packet, [
    { opacity: 0, transform: `translate3d(${positions[0]}px, -50%, 0)` },
    { opacity: 1, offset: .08 },
    { opacity: 1, offset: .48, transform: `translate3d(${positions[1]}px, -50%, 0)` },
    { opacity: .55, offset: .54, transform: `translate3d(${positions[1]}px, -50%, 0)` },
    { opacity: 1, offset: .9, transform: `translate3d(${positions[2]}px, -50%, 0)` },
    { opacity: 0, transform: `translate3d(${positions[2]}px, -50%, 0)` },
  ], { duration: reducedMotion.matches ? 1 : 1800 });
  animation.finished.then(() => {
    byId("connection-status").textContent = `${link.selected} The gateway forwarded the packet toward the internet.`;
  }).catch(() => {});
}

async function runPacketDemo(button, recover) {
  button.disabled = true;
  const receivedPiece = document.querySelector('[data-packet="3"]');
  if (recover) {
    byId("packet-status").textContent = "The sender retransmits only missing piece 3.";
    await playAcross(document.querySelector('[data-flight="3"]'), { duration: 1400 }).finished.catch(() => {});
    receivedPiece.classList.remove("lost");
    button.setAttribute("aria-pressed", "false");
    button.textContent = "Drop #3";
    byId("packet-status").textContent = "Piece 3 arrived. The receiver can rebuild NETWORK in order.";
  } else {
    byId("packet-status").textContent = "Seven numbered packets leave the sender. Watch piece 3 turn red and fall out halfway across.";
    const animations = [...document.querySelectorAll("[data-flight]")].map((token, index) => {
      const drop = index === 2;
      return playAcross(token, { drop, delay: index * 180, duration: drop ? 2200 : 1500 });
    });
    await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
    receivedPiece.classList.add("lost");
    button.setAttribute("aria-pressed", "true");
    button.textContent = "Resend #3";
    byId("packet-status").textContent = "Pieces 1, 2, 4, 5, 6, and 7 arrived. The gap identifies piece 3 for retransmission.";
  }
  button.disabled = false;
}

async function playPacketDelivery() {
  const dropButton = document.querySelector('[data-action="drop-packet"]');
  const receivedPiece = document.querySelector('[data-packet="3"]');
  receivedPiece.classList.remove("lost");
  dropButton.setAttribute("aria-pressed", "false");
  dropButton.textContent = "Drop #3";
  byId("packet-status").textContent = "Seven numbered teaching pieces are crossing the reliable-transport path…";
  const animations = [...document.querySelectorAll("[data-flight]")].map((token, index) =>
    playAcross(token, { delay: index * 90 })
  );
  await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
  byId("packet-status").textContent = "All seven teaching pieces arrived and rebuild NETWORK in order.";
}

async function runDnsLookup(button) {
  button.disabled = true;
  byId("dns-answer").textContent = "?";
  byId("dns-status").textContent = "No cached answer is available, so the browser asks its configured DNS resolver.";
  await playAcross(document.querySelector(".dns-query"), { duration: 750 }).finished.catch(() => {});
  byId("dns-status").textContent = "The resolver returns an address the browser can use to contact the website.";
  await playAcross(document.querySelector(".dns-response"), { reverse: true, duration: 750 }).finished.catch(() => {});
  byId("dns-answer").textContent = "142.250.183.14";
  byId("dns-status").textContent = "DNS is complete for this example. The browser can now start a connection to 142.250.183.14; a real answer can vary.";
  button.textContent = "Look up again ↻";
  button.disabled = false;
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  switch (button.dataset.action) {
    case "replay-route": {
      playOverview();
      break;
    }
    case "send-network-exchange": {
      sendNetworkExchange();
      break;
    }
    case "send-local": {
      sendLocal();
      break;
    }
    case "drop-packet": {
      runPacketDemo(button, button.getAttribute("aria-pressed") === "true");
      break;
    }
    case "replay-packets": {
      playPacketDelivery();
      break;
    }
    case "dns-lookup": {
      runDnsLookup(button);
      break;
    }
    case "replay-routing": {
      clearTimeout(routeConvergenceTimer);
      const route = byId("route-choice");
      const failed = byId("path-failure").checked;
      route.classList.toggle("failed", failed);
      route.classList.remove("converging");
      restartAnimation(route, "playing");
      byId("route-status").textContent = failed
        ? "Replaying the available alternate multi-hop path."
        : "Replaying the simplified primary multi-hop path after the device reaches its gateway.";
      break;
    }
    case "replay-transport": {
      showTransport(document.querySelector('[name="transport-demo"]:checked').value);
      break;
    }
    case "previous-step":
      stopStepPlayback();
      showStep(stepIndex - 1);
      break;
    case "next-step":
      stopStepPlayback();
      showStep(stepIndex + 1);
      break;
    case "select-step":
      stopStepPlayback();
      showStep(Number(button.dataset.stepIndex));
      break;
    case "play-steps":
      toggleStepPlayback();
      break;
    case "replay-steps":
      replaySteps();
      break;
    case "run-experiment":
      runExperiment(button.dataset.experiment);
      break;
  }
});

document.querySelectorAll(".prediction").forEach((form) => {
  const feedback = form.querySelector(".prediction-feedback");
  form.addEventListener("change", () => {
    form.querySelectorAll("label").forEach((label) => label.classList.remove("correct", "incorrect"));
    feedback.classList.remove("correct", "incorrect");
    feedback.textContent = "Answer changed. Check your reasoning when ready.";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const choice = new FormData(form).get(form.querySelector('input[type="radio"]').name);
    form.querySelectorAll("label").forEach((label) => label.classList.remove("correct", "incorrect"));
    feedback.classList.remove("correct", "incorrect");
    if (!choice) {
      feedback.textContent = "Choose an answer first.";
      return;
    }
    const correct = choice === form.dataset.answer;
    const selected = [...form.querySelectorAll('input[type="radio"]')]
      .find((input) => input.value === choice)
      ?.closest("label");
    selected?.classList.add(correct ? "correct" : "incorrect");
    feedback.classList.add(correct ? "correct" : "incorrect");
    feedback.textContent = correct ? form.dataset.correct : form.dataset.incorrect;
  });
});

document.querySelector('[data-choice="connection"]').addEventListener("change", (event) => {
  setLocalMode(event.target.value);
});

byId("overview-dns-cached").addEventListener("change", (event) => {
  overviewRun += 1;
  byId("overview-status").textContent = event.target.checked
    ? "Cached answer selected. The next journey will skip the DNS resolver side trip."
    : "Cache cleared for this teaching run. The next journey will query the DNS resolver.";
});

function showTransport(mode, animate = true) {
  const story = transportStories[mode];
  const output = byId("transport-output");
  output.dataset.mode = mode;
  renderTransportStory(output, story);
  if (animate) output.querySelectorAll(".transport-lane i").forEach((token) => {
    playAcross(token, {
      reverse: token.dataset.direction === "reverse",
      delay: Number(token.dataset.delay),
      duration: 760,
    });
  });
}

document.querySelector('[data-choice="transport"]').addEventListener("change", (event) => {
  showTransport(event.target.value);
});
showTransport("tcp", false);

let routeConvergenceTimer;

byId("path-failure").addEventListener("change", (event) => {
  const route = byId("route-choice");
  clearTimeout(routeConvergenceTimer);
  route.classList.remove("playing", "converging", "failed");
  if (!event.target.checked) {
    restartAnimation(route, "playing");
    byId("route-status").textContent = "The device sends to its gateway; traffic then crosses the simplified primary multi-hop path.";
    return;
  }

  route.classList.add("converging");
  byId("route-status").textContent = "The primary path failed. Packets pause while routing information converges…";
  routeConvergenceTimer = setTimeout(() => {
    route.classList.remove("converging");
    route.classList.add("failed");
    restartAnimation(route, "playing");
    byId("route-status").textContent = "After convergence, routers forward the packet along the available alternate multi-hop path.";
  }, motionTime(900));
});

let stepIndex = 0;
let stepPlaybackTimer;

function currentPageSteps() {
  return visiblePageSteps(byId("journey-dns-cached").checked);
}

function renderJourneyStages() {
  const steps = currentPageSteps();
  renderJourneyStageButtons(byId("journey-stages"), steps, stepIndex);
  const progress = byId("journey-progress");
  progress.max = steps.length;
  progress.value = stepIndex + 1;
  progress.textContent = `${stepIndex + 1} of ${steps.length}`;
}

function showStep(nextIndex) {
  const steps = currentPageSteps();
  stepIndex = clampStepIndex(nextIndex, steps.length);
  const step = steps[stepIndex];
  byId("step-count").textContent = `Stage ${stepIndex + 1} of ${steps.length}`;
  byId("step-title").textContent = step.title;
  byId("step-copy").textContent = step.copy;
  byId("step-where").textContent = step.where;
  byId("step-why").textContent = step.why;
  document.querySelector('[data-action="previous-step"]').disabled = stepIndex === 0;
  const next = document.querySelector('[data-action="next-step"]');
  next.disabled = stepIndex === steps.length - 1;
  next.textContent = stepIndex === steps.length - 1 ? "Complete ✓" : "Next →";
  renderJourneyStages();
}

function stopStepPlayback() {
  clearTimeout(stepPlaybackTimer);
  stepPlaybackTimer = undefined;
  const playButton = document.querySelector('[data-action="play-steps"]');
  if (playButton) playButton.textContent = "Play all";
}

function advanceStepPlayback() {
  const steps = currentPageSteps();
  if (stepIndex >= steps.length - 1) {
    stopStepPlayback();
    return;
  }
  showStep(stepIndex + 1);
  stepPlaybackTimer = setTimeout(advanceStepPlayback, teachingPause(1700));
}

function toggleStepPlayback() {
  if (stepPlaybackTimer) {
    stopStepPlayback();
    return;
  }
  if (stepIndex >= currentPageSteps().length - 1) showStep(0);
  document.querySelector('[data-action="play-steps"]').textContent = "Pause";
  stepPlaybackTimer = setTimeout(advanceStepPlayback, teachingPause(900));
}

function replaySteps() {
  stopStepPlayback();
  showStep(0);
  toggleStepPlayback();
}

byId("journey-dns-cached").addEventListener("change", (event) => {
  stopStepPlayback();
  stepIndex = 0;
  showStep(0);
  byId("step-copy").textContent = event.target.checked
    ? "A usable cached DNS answer is available, so this playback skips the DNS query and answer stages."
    : pageSteps[0].copy;
});

showStep(0);

function updateRangeOutput(input) {
  const suffix = input.id === "latency" || input.id === "jitter" || input.id === "route-recovery" ? " ms" : input.id === "bandwidth" ? " Mbps" : "%";
  byId(`${input.id}-output`).textContent = `${input.value}${suffix}`;
}

for (const input of document.querySelectorAll('.sliders input[type="range"]')) {
  input.addEventListener("input", () => updateRangeOutput(input));
}

byId("playground").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const result = calculateJourney({
    dnsCached: byId("dns-cached").checked,
    pathFailure: byId("journey-path-failure").checked,
    transport: form.get("journey-transport"),
    latency: Number(byId("latency").value),
    bandwidth: Number(byId("bandwidth").value),
    loss: Number(byId("loss").value),
    jitter: Number(byId("jitter").value),
    routeRecovery: Number(byId("route-recovery").value),
  });
  byId("result-empty").hidden = true;
  byId("result").hidden = false;
  byId("result-total").textContent = `${result.total.toLocaleString()} ms`;
  byId("result-outcome").textContent = result.outcome;
  byId("breakdown").replaceChildren();
  byId("event-log").replaceChildren();
  addBreakdown(byId("breakdown"), "DNS lookup", result.dns);
  addBreakdown(byId("breakdown"), "Path recovery", result.pathRecovery);
  addBreakdown(byId("breakdown"), "Secure setup", result.transportSetup);
  addBreakdown(byId("breakdown"), "HTTP round trip", result.request);
  addBreakdown(byId("breakdown"), "800 KB transfer", result.transfer);
  addBreakdown(byId("breakdown"), "Illustrative loss penalty", result.lossPenalty);
  addBreakdown(byId("breakdown"), "Jitter variation (not added)", result.jitter);
  result.events.forEach((entry) => addEvent(byId("event-log"), entry));
});

function runExperiment(name) {
  const form = byId("playground");
  form.reset();
  if (name === "latency") byId("latency").value = 200;
  if (name === "bandwidth") byId("bandwidth").value = 5;
  if (name === "loss") byId("loss").value = 3;
  if (name === "jitter") byId("jitter").value = 60;
  if (name === "dns") byId("dns-cached").checked = true;
  if (name === "quic") document.querySelector('[name="journey-transport"][value="quic"]').checked = true;
  if (name === "route") byId("journey-path-failure").checked = true;
  requestAnimationFrame(() => form.requestSubmit());
}

byId("playground").addEventListener("reset", () => {
  requestAnimationFrame(() => {
    document.querySelectorAll('.sliders input[type="range"]').forEach(updateRangeOutput);
    byId("result").hidden = true;
    byId("result-empty").hidden = false;
  });
});

if ("IntersectionObserver" in window) {
  const links = new Map([...document.querySelectorAll(".chapter-nav a")].map((link) => [link.hash.slice(1), link]));
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    links.forEach((link) => link.removeAttribute("aria-current"));
    links.get(visible.target.id)?.setAttribute("aria-current", "true");
  }, { rootMargin: "-25% 0px -60%", threshold: [0, .2, .5] });
  document.querySelectorAll(".lesson[id]").forEach((section) => observer.observe(section));
}
