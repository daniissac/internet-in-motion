export const byId = (id) => document.getElementById(id);

export function createElement(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text != null) node.textContent = options.text;
  if (options.attrs) {
    for (const [name, value] of Object.entries(options.attrs)) node.setAttribute(name, value);
  }
  if (options.dataset) {
    for (const [name, value] of Object.entries(options.dataset)) node.dataset[name] = value;
  }
  for (const child of children) node.append(child);
  return node;
}

export function renderTransportStory(output, story) {
  const head = createElement("div", { className: "transport-result-head" }, [
    createElement("span", { className: "eyebrow", text: "Result" }),
    createElement("strong", { text: story.title }),
    createElement("span", { text: story.summary }),
  ]);

  const lanes = createElement("div", { className: "transport-lanes" });
  for (const [label, token, direction, delay] of story.lanes) {
    const marker = createElement("i", {
      text: token,
      dataset: { direction, delay: String(delay) },
    });
    lanes.append(createElement("div", { className: "transport-lane" }, [
      createElement("span", { text: label }),
      marker,
    ]));
  }

  const journey = createElement("div", {
    className: "transport-journey",
    attrs: { "aria-hidden": "true" },
  }, [
    createElement("span", { className: "transport-endpoint", text: "Browser" }),
    lanes,
    createElement("span", { className: "transport-endpoint", text: "Server" }),
  ]);

  const events = createElement("ol", { className: "transport-events" });
  story.events.forEach(([title, copy], index) => {
    const item = document.createElement("li");
    const wrap = document.createElement("span");
    wrap.append(
      createElement("strong", { text: title }),
      document.createTextNode(copy),
    );
    item.append(createElement("b", { text: String(index + 1) }), wrap);
    events.append(item);
  });

  output.replaceChildren(head, journey, events);
}

export function renderJourneyStageButtons(list, steps, stepIndex) {
  list.replaceChildren(...steps.map((step, index) => {
    const button = createElement("button", {
      attrs: { type: "button" },
      dataset: { action: "select-step", stepIndex: String(index) },
    }, [
      createElement("i", { text: String(index + 1) }),
      createElement("span", { text: step.short }),
    ]);
    if (index === stepIndex) button.setAttribute("aria-current", "step");
    return createElement("li", {}, [button]);
  }));
}

export function addBreakdown(list, label, value) {
  const row = document.createElement("div");
  const term = document.createElement("dt");
  const detail = document.createElement("dd");
  term.textContent = label;
  detail.textContent = `${value.toLocaleString()} ms`;
  row.append(term, detail);
  list.append(row);
}

export function addEvent(list, [time, label, detail]) {
  const item = document.createElement("li");
  const timestamp = document.createElement("time");
  const copy = document.createElement("div");
  const heading = document.createElement("strong");
  const description = document.createElement("span");
  timestamp.textContent = `+${time.toLocaleString()} ms`;
  heading.textContent = label;
  description.textContent = detail;
  copy.append(heading, description);
  item.append(timestamp, copy);
  list.append(item);
}
