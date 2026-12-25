const $ = (id) => document.getElementById(id);
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const live = location.pathname === "/desk" || (location.hostname === "nodexa-drab.vercel.app" && !location.search.includes("demo=1"));
const states = ["Queued", "Running", "Retrying"];
const stages = [
  "Inquiry received",
  "Classify request",
  "Draft reply",
  "Approval",
];
const glyph = ["webhook", "scan-text", "sparkles", "shield-check"];
const colors = ["#79c8ff", "#c1a0ff", "#71dfbb", "#ff9864"];
const scopes = {
  Website: "site structure, design and forms",
  Mobile: "mobile user flows and device support",
  Store: "storefront, checkout and payments",
};
function draft(d, c) {
  return (
    "Hi " +
    d.name.split(" ")[0] +
    ",\n\nThanks for reaching out about " +
    d.company.replace(/\.$/, '') +
    ". I’d like to start by reviewing your " +
    scopes[c] +
    ". Which features are essential for launch, and what date do you have in mind?\n\nBest,\nArooj"
  );
}
function example(company, name, message, category, id) {
  const data = { name, company, message };
  return {
    id,
    data,
    category,
    status: id === 3 ? "Review" : "Approved",
    stage: id === 3 ? 3 : 4,
    log: [
      "Inquiry received",
      "Classified as " + category,
      "Template draft ready",
      ...(id === 3 ? [] : ["Approved"]),
    ],
    created: new Date(Date.now() - (4 - id) * 720000).toISOString(),
    draft: draft(data, category),
    attempts: 0,
  };
}
let rows = live
  ? []
  : JSON.parse(localStorage.getItem("nodexa.v1") || "null") || [
      example(
        "Forma Studio",
        "Mila Park",
        "We’re opening a second design studio and need a new website with a project gallery and a booking form. Can you help with the launch?",
        "Website",
        3,
      ),
      example(
        "Alto Fitness",
        "Ben Hart",
        "We need a mobile app for class bookings.",
        "Mobile",
        2,
      ),
      example(
        "Fern Goods",
        "Ella Wu",
        "We need a shop with a gift card checkout.",
        "Store",
        1,
      ),
    ];
let current = rows[0]?.id,
  historyMode = false,
  timer;
const selected = () => rows.find((x) => x.id === current) || rows[0];
function toast(t) {
  clearTimeout(timer);
  $("toast").textContent = t;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), 2600);
}
function persist() {
  if (!live) localStorage.setItem("nodexa.v1", JSON.stringify(rows));
}
async function api(data) {
  const r = await fetch(
    "/api/runs",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Nodexa": "1" },
          body: JSON.stringify(data),
        }
      : {},
  );
  if (!r.ok) throw Error("Unable to update this run. Refresh and try again.");
  return r.json();
}
async function refresh(force = false) {
  try {
    const list = await api(),
      prev = JSON.stringify(historyMode ? rows : selected());
    rows = list;
    if (force || JSON.stringify(historyMode ? rows : selected()) !== prev)
      render();
  } catch (e) {
    toast(e.message);
  }
}
const badge = (r) =>
  '<span class="badge ' +
  r.status +
  '">' +
  (r.status === "Review" ? "Needs approval" : r.status) +
  "</span>";
const stamp = (r) =>
  new Date(r.created).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
function render() {
  $("heading").textContent = historyMode ? "Run history" : "Client intake";
  $("flow").classList.toggle("on", !historyMode);
  $("history").classList.toggle("on", historyMode);
  $("mode").textContent = live ? "Cloud workspace" : "Browser demo";
  $("note").textContent =
    (live ? "Cloud workflow" : "Local templates") + " · No emails are sent";
  $("save").style.display = historyMode || !rows.length ? "none" : "flex";
  if (!rows.length) {
    $("view").innerHTML =
      '<div class="empty panel">Use New inquiry to start your first run.</div>';
    icons();
    return;
  }
  if (historyMode) {
    $("view").innerHTML =
      '<div class="panel">' +
      rows
        .map(
          (r) =>
            '<button class="row" data-run="' +
            r.id +
            '"><span class="mono">#' +
            r.id +
            "</span><b>" +
            esc(r.data.company) +
            '</b><span class="muted">' +
            stamp(r) +
            "</span>" +
            badge(r) +
            icon("chevron-right") +
            "</button>",
        )
        .join("") +
      "</div>";
    document.querySelectorAll("[data-run]").forEach(
      (b) =>
        (b.onclick = () => {
          current = Number(b.dataset.run);
          historyMode = false;
          render();
        }),
    );
    icons();
    return;
  }
  const r = selected(),
    d = r.data,
    review = r.status === "Review";
  const hints = [
    "Form submission",
    r.category || "Detect service",
    r.draft ? "Draft created" : "Prepare response",
    review ? "Waiting for you" : r.stage === 4 ? r.status : "Human review",
  ];
  $("view").innerHTML =
    '<div class="panel graph"><div class="line"><h3>Workflow run <span class="mono"> &nbsp; #' +
    String(r.id).padStart(4, "0") +
    "</span></h3>" +
    badge(r) +
    '</div><div class="nodes">' +
    stages
      .map(
        (s, i) =>
          (i
            ? '<div class="wire ' + (r.stage >= i ? "done" : "") + '"></div>'
            : "") +
          '<div style="--c:' +
          colors[i] +
          '" class="node ' +
          (i === r.stage ? "active" : "") +
          '"><small>' +
          (r.stage > i
            ? icon(i === 3 && r.status === "Rejected" ? "x" : "check")
            : "0" + (i + 1)) +
          '</small><div class="box">' +
          icon(glyph[i]) +
          "</div><h3>" +
          s +
          "</h3><p>" +
          hints[i] +
          "</p></div>",
      )
      .join("") +
    "</div></div>" +
    '<div class="split"><div class="panel"><div class="line"><h2>Client inquiry</h2><span class="muted">' +
    stamp(r) +
    '</span></div><div class="body"><div class="meta"><div class="avatar">' +
    esc(
      d.name
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join(""),
    ) +
    "</div><div><b>" +
    esc(d.name) +
    '</b><span class="muted">' +
    esc(d.company) +
    '</span></div><span class="tag">' +
    (r.category || "Pending") +
    "</span></div><blockquote>" +
    esc(d.message) +
    "</blockquote><details><summary>Activity log · " +
    r.log.length +
    " events</summary><ol>" +
    r.log.map((v) => "<li>" + esc(v) + "</li>").join("") +
    "</ol></details></div></div>" +
    '<div class="panel"><div class="line"><h2>Reply draft</h2><span class="muted">' +
    (review ? "Editable" : r.status) +
    '</span></div><div class="body">' +
    (r.draft
      ? '<textarea aria-label="Reply draft" id="reply" maxlength="3000" ' +
        (review ? "" : "readonly") +
        ">" +
        esc(r.draft) +
        '</textarea><div class="actions"><button id="copy">' +
        icon("clipboard-copy") +
        "Copy</button>" +
        (review
          ? '<button id="reject">Reject</button><button id="approve" class="primary">' +
            icon("check") +
            "Approve draft</button>"
          : badge(r)) +
        "</div>"
      : '<div class="empty">' +
        (r.status === "Failed"
          ? '<button id="retry">Retry run</button>'
          : r.status === "Retrying"
            ? "Timeout · Retrying automatically…"
            : stages[r.stage] + "…") +
        "</div>") +
    "</div></div></div>";
  icons();
  if ($("copy"))
    $("copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText($("reply").value);
        toast("Draft copied");
      } catch {
        $("reply").select();
        toast("Press Ctrl+C to copy");
      }
    };
  if (review) {
    $("approve").onclick = () => decide("Approved");
    $("reject").onclick = () => decide("Rejected");
  }
  if ($("retry")) $("retry").onclick = () => decide("retry");
}
async function decide(action) {
  const r = selected(),
    value = $("reply")?.value.trim();
  if (!value && action !== "retry") return toast("Enter a reply first");
  try {
    if (live) {
      await api({ action, draft: value, id: r.id });
      await refresh(true);
    } else {
      r.status = action;
      r.stage = 4;
      r.draft = value;
      r.log.push(action);
      persist();
      render();
    }
    toast(
      action === "retry" ? "Queued for retry" : action + " · No message sent",
    );
  } catch (e) {
    toast(e.message);
  }
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    d = Object.fromEntries(new FormData(form));
  for (const key of ["name", "company", "message"]) {
    d[key] = d[key].trim();
    if (!d[key]) {
      form.elements[key].focus();
      return;
    }
  }
  d.fault = !!d.fault;
  d.event = crypto.randomUUID();
  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  try {
    if (live) {
      current = (await api(d)).id;
      rows = await api();
    } else {
      current = rows[0].id + 1;
      rows.unshift({
        id: current,
        status: "Running",
        data: d,
        stage: 1,
        created: new Date().toISOString(),
        due: Date.now() + 1050,
        attempts: 0,
        draft: "",
        category: "",
        log: ["Inquiry received"],
      });
      persist();
    }
    $("modal").close();
    historyMode = false;
    render();
  } catch (err) {
    $("modal").close();
    toast(err.message);
  } finally {
    button.disabled = false;
  }
};
$("new").onclick = () => $("modal").showModal();
$("close").onclick = () => $("modal").close();
$("history").onclick = () => {
  historyMode = true;
  render();
};
$("flow").onclick = () => {
  historyMode = false;
  render();
};
$("save").onclick = () => {
  const r = selected(),
    a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }),
  );
  a.download = "nodexa-run-" + r.id + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
function advance() {
  let changed = false;
  for (const r of rows) {
    if (!states.includes(r.status) || r.due > Date.now()) continue;
    if (!r.attempts && r.data.fault) {
      r.attempts++;
      r.status = "Retrying";
      r.log.push("Timeout · retry scheduled");
      r.due = Date.now() + 2000;
    } else if (r.stage === 1) {
      const t = r.data.message.toLowerCase();
      r.category = /shop|store|checkout|commerce/.test(t)
        ? "Store"
        : /mobile|android|ios|flutter/.test(t)
          ? "Mobile"
          : "Website";
      r.log.push("Classified as " + r.category);
      r.stage = 2;
      r.status = "Running";
      r.due = Date.now() + 1400;
    } else {
      r.draft = draft(r.data, r.category);
      r.stage = 3;
      r.log.push("Template draft ready");
      r.status = "Review";
    }
    changed = true;
    if (historyMode || r.id === current) render();
  }
  if (changed) persist();
}
render();
if (live) {
  refresh(true);
  setInterval(() => { if (!document.hidden && rows.some(r => states.includes(r.status))) refresh() }, 1300);
} else {
  persist();
  setInterval(advance, 180);
}
