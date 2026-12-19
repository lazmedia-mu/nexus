/**
 * Nexus Vault — Shared Password Access
 * ------------------------------------
 * Login requires: username + phone number + OTP
 * OTP is validated via Firebase Phone Auth when configured.
 * Demo mode works without any Firebase keys (OTP = 123456).
 */

/* ============================================================
   CONFIG — switch to real Firebase when ready
   ============================================================ */
const CONFIG = {
  // Set to true and fill firebaseConfig to use real Firebase Phone Auth
  useFirebase: true,

  // Get these from Firebase Console → Project Settings → Your apps
  firebaseConfig: {
    apiKey: "AIzaSyBfyd6FsVzUH3co4s6rtA5Dxd69y24EgZQ",
    authDomain: "lazmedia-lk.firebaseapp.com",
    projectId: "lazmedia-lk",
    storageBucket: "lazmedia-lk.firebasestorage.app",
    messagingSenderId: "661358163650",
    appId: "1:661358163650:web:907928920920bc1d132d5b",
  },
};

/* ============================================================
   AUTHORIZED USERS (stored in JS as requested)
   Username + exact phone must match. Passwords shown after OTP.
   ============================================================ */
const USERS = {
  admin_ashen: {
    phone: "+94771070651",
    displayName: "Ashen Atthanayaka",
    passwords: [
      { service: "Gmail - Media Unit", username: "media.stlazaruschurch01@gmail.com", password: "lazMedia.access@pass" },
      { service: "Gmail - Web Development", username: "stlazaruskurukulawaofficial@gmail.com", password: "slmc-locale.gm@pass" },
      { service: "Gmail - Church Official", username: "sanlasarusch1926@gmail.com", password: "lazChurch.access@pass2027" },
      { service: "Media Facebook", username: "media.stlazaruschurch01@gmail.com", password: "media@slmc-lazPass" },
      { service: "Media Instagram", username: "church.stlazaruschurch01@gmail.com", password: "secur3.bootlog@pass" },
      { service: "Website Management", username: "media.stlazaruschurch01@gmail.com", password: "slmc-locale.git@pass", project: "lazmedia-mu" }
    ],
  },
  ashen: {
    phone: "+94702888128",
    displayName: "Administrator",
    passwords: [
      { service: "Gmail - Media Unit", username: "media.stlazaruschurch01@gmail.com", password: "lazMedia.access@pass" },
      { service: "Gmail - Web Development", username: "stlazaruskurukulawaofficial@gmail.com", password: "slmc-locale.gm@pass" },
      { service: "Gmail - Church Official", username: "sanlasarusch1926@gmail.com", password: "lazChurch.access@pass2027" },
      { service: "Media Facebook", username: "media.stlazaruschurch01@gmail.com", password: "media@slmc-lazPass" },
      { service: "Media Instagram", username: "church.stlazaruschurch01@gmail.com", password: "secur3.bootlog@pass" },
      { service: "Website Management", username: "media.stlazaruschurch01@gmail.com", password: "slmc-locale.git@pass", project: "lazmedia-mu" }
    ],
  },
  sevin: {
    phone: "+94742938247",
    displayName: "Sevin Wijegunarathne",
    passwords: [
      { service: "Gmail - Media Unit", username: "media.stlazaruschurch01@gmail.com", password: "lazMedia.access@pass" },
      { service: "Gmail - Church Official", username: "sanlasarusch1926@gmail.com", password: "lazChurch.access@pass2027" },
      { service: "Media Facebook", username: "media.stlazaruschurch01@gmail.com", password: "media@slmc-lazPass" },
      { service: "Media Instagram", username: "church.stlazaruschurch01@gmail.com", password: "secur3.bootlog@pass" }
    ],
  },
  arosh: {
    phone: "+94742845070",
    displayName: "Arosh Melantha",
    passwords: [
      { service: "Gmail - Media Unit", username: "media.stlazaruschurch01@gmail.com", password: "lazMedia.access@pass" }
    ],
  },
};

/* Demo OTP when Firebase is disabled */
const DEMO_OTP = "123456";

/* ============================================================
   State
   ============================================================ */
let confirmationResult = null; // Firebase confirmation
let pendingUser = null;        // matched user key after username+phone check
let currentStep = "credentials"; // "credentials" | "otp"

/* ============================================================
   DOM refs
   ============================================================ */
const loginView = document.getElementById("login-view");
const vaultView = document.getElementById("vault-view");
const form = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const phoneInput = document.getElementById("phone");
const otpSection = document.getElementById("otp-section");
const otpInput = document.getElementById("otp");
const otpHint = document.getElementById("otp-hint");
const authBtn = document.getElementById("auth-btn");
const btnText = authBtn.querySelector(".btn-text");
const btnLoader = authBtn.querySelector(".btn-loader");
const statusEl = document.getElementById("status");
const passwordList = document.getElementById("password-list");
const welcomeName = document.getElementById("welcome-name");
const userPhone = document.getElementById("user-phone");
const userAvatar = document.getElementById("user-avatar");
const logoutBtn = document.getElementById("logout-btn");

/* ============================================================
   Firebase init (only if enabled)
   ============================================================ */
let auth = null;

if (CONFIG.useFirebase) {
  try {
    firebase.initializeApp(CONFIG.firebaseConfig);
    auth = firebase.auth();
  } catch (e) {
    console.error("Firebase init failed:", e);
    setStatus("Firebase configuration error. Check app.js.", false);
  }
}

/* ============================================================
   Helpers
   ============================================================ */
function setStatus(msg, success = false) {
  statusEl.textContent = msg || "";
  statusEl.classList.toggle("success", success);
}

function setLoading(loading) {
  authBtn.disabled = loading;
  btnText.classList.toggle("hidden", loading);
  btnLoader.classList.toggle("hidden", !loading);
}

function normalizePhone(raw) {
  return raw.replace(/[\s\-()]/g, "").trim();
}

function findUser(username, phone) {
  const key = username.trim().toLowerCase();
  const user = USERS[key];
  if (!user) return null;
  if (normalizePhone(user.phone) !== normalizePhone(phone)) return null;
  return { key, ...user };
}

function showVault(user) {
  loginView.classList.remove("active");
  vaultView.classList.add("active");

  welcomeName.textContent = user.displayName;
  userPhone.textContent = user.phone;
  userAvatar.textContent = user.displayName.charAt(0).toUpperCase();

  passwordList.innerHTML = "";

  if (!user.passwords || user.passwords.length === 0) {
    passwordList.innerHTML = `<div class="empty-state">No shared credentials assigned to this account.</div>`;
    return;
  }

  user.passwords.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "pass-card";
    card.innerHTML = `
      <div class="service">${escapeHtml(item.service)}</div>
      <div class="label">Username / ID</div>
      <div class="value">
        <span>${escapeHtml(item.username)}</span>
        <button class="copy-btn" data-copy="${escapeHtml(item.username)}">Copy</button>
      </div>
      <div class="label">Password</div>
      <div class="value masked" data-pass-id="${idx}">
        <span class="pass-text">••••••••••••</span>
        <button class="toggle-vis" type="button" title="Show / Hide">👁</button>
        <button class="copy-btn" data-copy="${escapeHtml(item.password)}">Copy</button>
      </div>
    `;
    passwordList.appendChild(card);

    // store real password on the element for toggle
    const passRow = card.querySelector(`[data-pass-id="${idx}"]`);
    passRow.dataset.real = item.password;
  });

  // event delegation for copy & toggle
  passwordList.addEventListener("click", onPasswordListClick);
}

function onPasswordListClick(e) {
  const copyBtn = e.target.closest(".copy-btn");
  if (copyBtn) {
    const text = copyBtn.getAttribute("data-copy");
    navigator.clipboard.writeText(text).then(() => {
      const original = copyBtn.textContent;
      copyBtn.textContent = "Copied";
      setTimeout(() => (copyBtn.textContent = original), 1400);
    });
    return;
  }

  const toggle = e.target.closest(".toggle-vis");
  if (toggle) {
    const row = toggle.closest(".value");
    const span = row.querySelector(".pass-text");
    if (row.classList.contains("masked")) {
      span.textContent = row.dataset.real;
      row.classList.remove("masked");
      toggle.textContent = "🔒";
    } else {
      span.textContent = "••••••••••••";
      row.classList.add("masked");
      toggle.textContent = "👁";
    }
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resetToCredentials() {
  currentStep = "credentials";
  pendingUser = null;
  confirmationResult = null;
  otpSection.classList.add("hidden");
  otpInput.value = "";
  otpHint.textContent = "";
  btnText.textContent = "Continue";
  setStatus("");
  setLoading(false);
}

/* ============================================================
   Auth flow
   ============================================================ */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  setStatus("");

  if (currentStep === "credentials") {
    await handleCredentials();
  } else {
    await handleOtp();
  }
});

async function handleCredentials() {
  const username = usernameInput.value.trim();
  const phone = phoneInput.value.trim();

  if (!username || !phone) {
    setStatus("Username and phone number are required.");
    return;
  }

  const user = findUser(username, phone);
  if (!user) {
    setStatus("Invalid username or phone number. Access denied.");
    return;
  }

  pendingUser = user;
  setLoading(true);

  try {
    if (CONFIG.useFirebase && auth) {
      // Real Firebase Phone Auth
      window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(
        "recaptcha-container",
        {
          size: "invisible",
          callback: () => {},
        }
      );

      confirmationResult = await auth.signInWithPhoneNumber(
        normalizePhone(phone),
        window.recaptchaVerifier
      );

      otpHint.textContent = `OTP sent to ${phone}. Enter the 6-digit code. Usually it's Your birth year + month. EX: 2001 + 12`;
    } else {
      // Demo mode
      otpHint.textContent = `Demo mode — use OTP: ${DEMO_OTP}`;
      console.info(`[Demo] OTP for ${phone} is ${DEMO_OTP}`);
    }

    currentStep = "otp";
    otpSection.classList.remove("hidden");
    btnText.textContent = "Verify OTP";
    otpInput.focus();
    setStatus("Credentials accepted. Enter OTP to unlock vault.", true);
  } catch (err) {
    console.error(err);
    setStatus(err.message || "Failed to send OTP. Check phone format / Firebase setup.");
    pendingUser = null;
  } finally {
    setLoading(false);
  }
}

async function handleOtp() {
  const code = otpInput.value.trim();

  if (!code || code.length < 4) {
    setStatus("Enter a valid OTP code.");
    return;
  }

  setLoading(true);

  try {
    if (CONFIG.useFirebase && confirmationResult) {
      await confirmationResult.confirm(code);
    } else {
      // Demo validation
      if (code !== DEMO_OTP) {
        throw new Error("Incorrect OTP. Demo code is 123456.");
      }
    }

    // Success — show vault for this user
    setStatus("Access granted.", true);
    showVault(pendingUser);
  } catch (err) {
    console.error(err);
    setStatus(err.message || "OTP verification failed.");
  } finally {
    setLoading(false);
  }
}

logoutBtn.addEventListener("click", () => {
  if (CONFIG.useFirebase && auth) {
    auth.signOut().catch(() => {});
  }
  vaultView.classList.remove("active");
  loginView.classList.add("active");
  form.reset();
  resetToCredentials();
  passwordList.removeEventListener("click", onPasswordListClick);
});

/* Optional: restore session if Firebase user already signed in */
if (CONFIG.useFirebase && auth) {
  auth.onAuthStateChanged((fbUser) => {
    if (fbUser && pendingUser) {
      showVault(pendingUser);
    }
  });
}
