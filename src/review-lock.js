const dialog = document.getElementById("reviewLock");
const form = dialog.querySelector("form");
const pin = document.getElementById("reviewPin");
const repeat = document.getElementById("repeatPin");
const cancel = document.getElementById("cancelLock");
const error = document.getElementById("lockError");
const lockButton = document.getElementById("lockReview");
const endLock = document.getElementById("endLock");
let temporaryPin = null;
let idleMs = 0;
let deadline = 0;
let timer;

function checkDeadline() {
  if (!deadline) return false;
  const remaining = deadline - Date.now();
  clearTimeout(timer);
  if (remaining > 0) {
    timer = setTimeout(checkDeadline, remaining);
    return false;
  }
  openLock();
  return true;
}

function recordActivity(event) {
  if (!deadline || !event.isTrusted) return;
  if (Date.now() >= deadline) {
    openLock();
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  deadline = Date.now() + idleMs;
}

for (const type of ["pointermove", "pointerdown", "keydown", "wheel", "click", "drop"]) {
  document.addEventListener(type, recordActivity, { capture: true, passive: false });
}
document.addEventListener("visibilitychange", checkDeadline);
window.addEventListener("pageshow", checkDeadline);
window.addEventListener("focus", checkDeadline);

function warnBeforeLeaving(event) {
  event.preventDefault();
  event.returnValue = true;
}

function renderLock() {
  const locked = temporaryPin !== null;
  form.reset();
  error.textContent = "";
  repeat.disabled = locked;
  document.getElementById("repeatLabel").hidden = locked;
  cancel.hidden = locked;
  document.getElementById("idleLabel").hidden = locked;
  document.getElementById("endLabel").hidden = !locked || !idleMs;
  document.getElementById("lockTitle").textContent = locked ? "Review locked" : "Lock this tab";
  document.getElementById("submitLock").textContent = locked ? "Unlock" : "Lock tab";
  document.getElementById("lockHelp").hidden = locked;
  pin.focus();
}

function openLock() {
  clearTimeout(timer);
  deadline = 0;
  if (temporaryPin !== null) window.addEventListener("beforeunload", warnBeforeLeaving);
  dialog.showModal();
  renderLock();
}

lockButton.onclick = openLock;
cancel.onclick = () => dialog.close();
dialog.onclose = () => form.reset();
dialog.oncancel = (event) => {
  if (temporaryPin !== null) event.preventDefault();
};
form.onsubmit = (event) => {
  event.preventDefault();
  if (temporaryPin === null) {
    if (pin.value !== repeat.value) {
      error.textContent = "PINs do not match.";
      repeat.select();
      return;
    }
    idleMs = Number(document.getElementById("idleMinutes").value) * 60_000;
    temporaryPin = pin.value;
    window.addEventListener("beforeunload", warnBeforeLeaving);
    renderLock();
    return;
  }
  if (pin.value !== temporaryPin) {
    error.textContent = "Incorrect PIN.";
    pin.value = "";
    pin.focus();
    return;
  }
  if (endLock.checked) idleMs = 0;
  if (idleMs) {
    deadline = Date.now() + idleMs;
    timer = setTimeout(checkDeadline, idleMs);
    lockButton.textContent = `Lock · ${idleMs / 60_000} min`;
  } else {
    temporaryPin = null;
    lockButton.textContent = "Lock";
  }
  window.removeEventListener("beforeunload", warnBeforeLeaving);
  dialog.close();
};

document.addEventListener("keydown", (event) => {
  if (dialog.open) event.stopImmediatePropagation();
}, true);
for (const type of ["dragover", "drop"]) {
  document.addEventListener(type, (event) => {
    if (!dialog.open) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}
