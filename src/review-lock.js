const dialog = document.getElementById("reviewLock");
const form = dialog.querySelector("form");
const pin = document.getElementById("reviewPin");
const repeat = document.getElementById("repeatPin");
const cancel = document.getElementById("cancelLock");
const error = document.getElementById("lockError");
let temporaryPin = null;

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
  document.getElementById("lockTitle").textContent = locked ? "Review locked" : "Lock this tab";
  document.getElementById("submitLock").textContent = locked ? "Unlock" : "Lock tab";
  document.getElementById("lockHelp").hidden = locked;
  pin.focus();
}

document.getElementById("lockReview").onclick = () => {
  dialog.showModal();
  renderLock();
};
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
  temporaryPin = null;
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
