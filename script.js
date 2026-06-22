'use strict';

// ── Configuration ──────────────────────────────────────────────────────────────
const TOTAL_STEPS = 5;       // Includes the final success screen
const FORM_STEPS  = 4;       // Actual user-input steps (shown in counter)

// ── State ──────────────────────────────────────────────────────────────────────
let currentStep  = 1;
let navigatingBack = false;

// ── DOM References ─────────────────────────────────────────────────────────────
const prevBtn      = document.getElementById('prevBtn');
const nextBtn      = document.getElementById('nextBtn');
const stepCounter  = document.getElementById('stepCounter');
const navFooter    = document.getElementById('navFooter');
const progressFill = document.getElementById('progressFill');
const restartBtn   = document.getElementById('restartBtn');

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Returns the .step[data-step="n"] element */
function getStepNode(n) {
  return document.querySelector(`.step[data-step="${n}"]`);
}

/** Returns the <fieldset id="stepN"> element */
function getFieldset(n) {
  return document.getElementById(`step${n}`);
}

/** Capitalises first letter of a string */
function capitalise(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ── Core Update ────────────────────────────────────────────────────────────────

/**
 * Re-renders the entire UI to reflect `currentStep`.
 * Call this after any change to currentStep.
 */
function updateUI() {
  updateProgressBar();
  updateStepNodes();
  updateFieldsets();
  updateNavigation();
}

/** Moves the gradient fill along the connector track */
function updateProgressBar() {
  // 0% at step 1 → 100% at step TOTAL_STEPS
  const pct = ((currentStep - 1) / (TOTAL_STEPS - 1)) * 100;
  progressFill.style.width = `${pct}%`;
}

/** Applies .active / .completed classes and updates circle labels */
function updateStepNodes() {
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    const node   = getStepNode(i);
    const circle = node.querySelector('.step-circle span');

    node.classList.remove('active', 'completed');

    if (i < currentStep) {
      node.classList.add('completed');
      circle.textContent = '✓';
    } else if (i === currentStep) {
      node.classList.add('active');
      // Restore original number for active (in case we came back)
      circle.textContent = i === TOTAL_STEPS ? '✓' : i;
    } else {
      // Future step — show original number
      circle.textContent = i === TOTAL_STEPS ? '✓' : i;
    }
  }
}

/** Shows only the current fieldset, applying slide direction class */
function updateFieldsets() {
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    const fs = getFieldset(i);

    // Remove both state classes first
    fs.classList.remove('active', 'slide-back');

    if (i === currentStep) {
      fs.classList.add('active');
      if (navigatingBack) {
        fs.classList.add('slide-back');
      }
    }
  }
}

/** Updates buttons, counter, and footer visibility */
function updateNavigation() {
  // Hide entire footer on success screen
  if (currentStep === TOTAL_STEPS) {
    navFooter.style.display = 'none';
    return;
  }

  navFooter.style.display = 'flex';

  // Back button: disabled on step 1
  prevBtn.disabled = currentStep === 1;

  // Step counter
  stepCounter.textContent = `Step ${currentStep} of ${FORM_STEPS}`;

  // Next button: switch to Submit on last input step
  const isLastInputStep = currentStep === TOTAL_STEPS - 1;

  if (isLastInputStep) {
    nextBtn.innerHTML = `
      Submit
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    nextBtn.classList.add('submit-mode');
  } else {
    nextBtn.innerHTML = `
      Next
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M6 3L11 8L6 13" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    nextBtn.classList.remove('submit-mode');
  }
}

// ── Review Population ──────────────────────────────────────────────────────────

/** Reads form values and populates the Review (step 4) summary card */
function populateReview() {
  const get = (id) => document.getElementById(id)?.value.trim() || '—';

  // Account
  document.getElementById('rev-username').textContent = get('username');
  document.getElementById('rev-email').textContent    = get('email');

  // Personal
  const fname = get('firstname');
  const lname = get('lastname');
  const name  = [fname, lname].filter(v => v !== '—').join(' ') || '—';
  document.getElementById('rev-name').textContent  = name;
  document.getElementById('rev-phone').textContent = get('phone');

  const dobRaw = get('dob');
  if (dobRaw !== '—') {
    try {
      const d = new Date(dobRaw + 'T00:00:00');
      document.getElementById('rev-dob').textContent = d.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
      });
    } catch {
      document.getElementById('rev-dob').textContent = dobRaw;
    }
  } else {
    document.getElementById('rev-dob').textContent = '—';
  }

  // Preferences
  const checkedTheme = document.querySelector('input[name="theme"]:checked');
  document.getElementById('rev-theme').textContent =
    checkedTheme ? capitalise(checkedTheme.value) : '—';

  document.getElementById('rev-email-notif').textContent =
    document.getElementById('toggleEmail')?.checked ? 'Enabled' : 'Disabled';

  document.getElementById('rev-sms').textContent =
    document.getElementById('toggleSMS')?.checked ? 'Enabled' : 'Disabled';
}

// ── Navigation Handlers ────────────────────────────────────────────────────────

nextBtn.addEventListener('click', () => {
  if (currentStep >= TOTAL_STEPS) return;

  navigatingBack = false;

  // Populate review card just before showing it
  if (currentStep === TOTAL_STEPS - 2) {
    populateReview();
  }

  currentStep++;
  updateUI();
});

prevBtn.addEventListener('click', () => {
  if (currentStep <= 1) return;

  navigatingBack = true;
  currentStep--;
  navFooter.style.display = 'flex';
  updateUI();
});

restartBtn.addEventListener('click', resetForm);

// ── Reset ──────────────────────────────────────────────────────────────────────

/** Resets the entire form back to step 1 */
function resetForm() {
  currentStep    = 1;
  navigatingBack = false;

  // Clear text / email / password / tel / date inputs
  document.querySelectorAll(
    'input[type="text"], input[type="email"], input[type="password"], input[type="tel"], input[type="date"]'
  ).forEach(input => { input.value = ''; });

  // Reset radio buttons to first option (Light theme)
  const radios = document.querySelectorAll('input[name="theme"]');
  radios.forEach((r, i) => { r.checked = i === 0; });

  // Reset toggles
  const emailToggle = document.getElementById('toggleEmail');
  const smsToggle   = document.getElementById('toggleSMS');
  if (emailToggle) emailToggle.checked = true;
  if (smsToggle)   smsToggle.checked   = false;

  // Restore nav footer before updateUI (it may be hidden)
  navFooter.style.display = 'flex';

  updateUI();
}

// ── Init ───────────────────────────────────────────────────────────────────────
updateUI();