// IQ Survey — front end
const GMAIL_RE = /^[a-z0-9](?:[a-z0-9.]{4,28}[a-z0-9])@gmail\.com$/i;
const NAME_RE = /^[\p{L}][\p{L} .'-]{0,49}$/u;

function validateGmail(raw) {
  const email = raw.trim().toLowerCase();
  if (!email) return "Gmail is required.";
  if (!email.endsWith("@gmail.com")) return "Please use a Gmail address (ends with @gmail.com).";
  const local = email.split("@")[0];
  if (local.includes("..")) return "Gmail can't have two dots in a row.";
  if (local.replace(/\./g, "").length < 6) return "Gmail usernames have at least 6 letters/numbers.";
  if (!GMAIL_RE.test(email)) return "That isn't a valid Gmail address.";
  return "";
}
function validateName(v, label) {
  if (!v.trim()) return `${label} is required.`;
  if (!NAME_RE.test(v.trim())) return `${label} should contain letters only.`;
  return "";
}

const QUESTIONS = [
  { q: "What number comes next? 2, 4, 8, 16, …", o: ["24", "32", "30", "20"], a: 1 },
  { q: "Book is to Reading as Fork is to…", o: ["Drawing", "Writing", "Eating", "Stirring"], a: 2 },
  { q: "Which word does NOT belong?", o: ["Apple", "Banana", "Carrot", "Mango"], a: 2 },
  { q: "What number comes next? 1, 1, 2, 3, 5, 8, …", o: ["11", "12", "13", "15"], a: 2 },
  { q: "If all Bloops are Razzies and all Razzies are Lazzies, are all Bloops definitely Lazzies?", o: ["Yes", "No", "Cannot be determined"], a: 0 },
  { q: "A bat and a ball cost ₱110 in total. The bat costs ₱100 more than the ball. How much is the ball?", o: ["₱10", "₱5", "₱1", "₱15"], a: 1 },
  { q: "Which letter comes next? A, C, F, J, O, …", o: ["S", "T", "U", "V"], a: 2 },
  { q: "Mary's father has 5 daughters: Nana, Nene, Nini, Nono. What is the 5th daughter's name?", o: ["Nunu", "Mary", "Nina", "Nona"], a: 1 },
  { q: "If 5 machines take 5 minutes to make 5 items, how long do 100 machines take to make 100 items?", o: ["100 minutes", "20 minutes", "5 minutes", "1 minute"], a: 2 },
  { q: "Rearrange the letters “CIFAIPC” — you get the name of a(n)…", o: ["City", "Animal", "Ocean", "Country"], a: 2 },
];

const $ = (id) => document.getElementById(id);
const state = { info: null, i: 0, answers: Array(QUESTIONS.length).fill(null) };

function show(id) {
  document.querySelectorAll(".step").forEach((s) => s.classList.toggle("active", s.id === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function setBar(p) { $("bar").style.width = p + "%"; }
function setErr(field, msg) {
  document.querySelector(`.err[data-for="${field}"]`).textContent = msg;
  $(field).classList.toggle("bad", !!msg);
}

// live validation for email
$("email").addEventListener("blur", () => setErr("email", validateGmail($("email").value)));
["firstName", "lastName", "email"].forEach((f) => $(f).addEventListener("input", () => setErr(f, "")));

$("info-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const firstName = $("firstName").value, lastName = $("lastName").value, email = $("email").value;
  const errs = {
    firstName: validateName(firstName, "Name"),
    lastName: validateName(lastName, "Last name"),
    email: validateGmail(email),
  };
  Object.entries(errs).forEach(([k, v]) => setErr(k, v));
  const firstBad = Object.keys(errs).find((k) => errs[k]);
  if (firstBad) return $(firstBad).focus();
  state.info = { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase() };
  state.i = 0;
  renderQ();
  show("step-quiz");
});

function renderQ() {
  const { q, o } = QUESTIONS[state.i];
  $("qcount").textContent = `Question ${state.i + 1} of ${QUESTIONS.length}`;
  $("qtext").textContent = q;
  $("options").innerHTML = "";
  o.forEach((text, idx) => {
    const b = document.createElement("button");
    b.className = "opt" + (state.answers[state.i] === idx ? " sel" : "");
    b.textContent = text;
    b.onclick = () => { state.answers[state.i] = idx; renderQ(); };
    $("options").appendChild(b);
  });
  $("prev").style.visibility = state.i === 0 ? "hidden" : "visible";
  $("next").disabled = state.answers[state.i] === null;
  $("next").textContent = state.i === QUESTIONS.length - 1 ? "Finish ✓" : "Next →";
  setBar(((state.i) / QUESTIONS.length) * 100);
}

$("prev").onclick = () => { if (state.i > 0) { state.i--; renderQ(); } };
$("next").onclick = () => {
  if (state.i < QUESTIONS.length - 1) { state.i++; renderQ(); }
  else finish();
};

async function finish() {
  setBar(100);
  const correct = state.answers.reduce((n, a, i) => n + (a === QUESTIONS[i].a ? 1 : 0), 0);
  const iq = Math.round(70 + correct * 7); // 70–140 informal scale
  $("r-name").textContent = state.info.firstName;
  $("r-iq").textContent = iq;
  $("r-detail").textContent = `You answered ${correct} of ${QUESTIONS.length} correctly.`;
  const status = $("r-status");
  status.className = "status"; status.textContent = "Saving your response…";
  show("step-result");
  try {
    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...state.info, answers: state.answers, correct, iq }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not save.");
    status.className = "status ok"; status.textContent = "✓ Your response was recorded.";
  } catch (err) {
    status.className = "status bad"; status.textContent = "Couldn't save your response: " + err.message;
  }
}

$("restart").onclick = () => {
  state.answers.fill(null); state.i = 0; setBar(0); show("step-info");
};
