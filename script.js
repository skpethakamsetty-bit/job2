// Storage Keys & Admin Credentials
const USER_STORAGE_KEY = "careerlog_session_user";
const APPS_STORAGE_KEY = "careerlog_applications";

const ADMIN_EMAIL = "admin@careerlog.com";
const ADMIN_PASSWORD = "admin123";

// Default Initial Records (so Candidates see listings on first visit)
const DEFAULT_APPLICATIONS = [
  {
    id: "101",
    company: "Zoho Corporation",
    role: "Software Developer Intern",
    date: "2026-12-05",
    status: "Interview",
  },
  {
    id: "102",
    company: "Freshworks",
    role: "Frontend Engineer Intern",
    date: "2026-12-09",
    status: "Applied",
  },
  {
    id: "103",
    company: "Infosys",
    role: "Systems Engineer Trainee",
    date: "2026-11-28",
    status: "Offer",
  },
];

// DOM References: Toast Notification
const toastContainer = document.getElementById("toast-container");
const toastChannel = document.getElementById("toast-channel");
const toastMessage = document.getElementById("toast-message");
const toastClose = document.getElementById("toast-close");

// DOM References: Views & Tabs
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const tabCandidate = document.getElementById("tab-candidate");
const tabAdmin = document.getElementById("tab-admin");
const candidateAuthPanel = document.getElementById("candidate-auth-panel");
const adminAuthPanel = document.getElementById("admin-auth-panel");

// DOM References: Candidate OTP Auth
const otpRequestForm = document.getElementById("otp-request-form");
const candidateNameInput = document.getElementById("candidate-name");
const contactIdentifierInput = document.getElementById("contact-identifier");
const candidateError = document.getElementById("candidate-error");

const otpVerifyForm = document.getElementById("otp-verify-form");
const otpSentLabel = document.getElementById("otp-sent-label");
const changeContactBtn = document.getElementById("change-contact-btn");
const otpCodeInput = document.getElementById("otp-code-input");
const otpError = document.getElementById("otp-error");
const resendOtpBtn = document.getElementById("resend-otp-btn");

// DOM References: Gmail Modal
const gmailOpenBtn = document.getElementById("gmail-open-btn");
const gmailModal = document.getElementById("gmail-modal");
const closeGmailModal = document.getElementById("close-gmail-modal");
const gmailAccountButtons = document.querySelectorAll(".gmail-account-item");
const customGmailForm = document.getElementById("custom-gmail-form");
const customGmailInput = document.getElementById("custom-gmail-input");
const gmailModalError = document.getElementById("gmail-modal-error");

// DOM References: Admin Auth
const adminLoginForm = document.getElementById("admin-login-form");
const adminEmailInput = document.getElementById("admin-email");
const adminPasswordInput = document.getElementById("admin-password");
const adminError = document.getElementById("admin-error");

// DOM References: Dashboard & Role Controls
const logoutBtn = document.getElementById("logout-btn");
const rolePill = document.getElementById("role-pill");
const workspaceSubtitle = document.getElementById("workspace-subtitle");
const readonlyNotice = document.getElementById("readonly-notice");
const workspaceGrid = document.getElementById("workspace-grid");
const adminFormPanel = document.getElementById("admin-form-panel");
const actionsHeader = document.getElementById("actions-header");

const userAvatar = document.getElementById("user-avatar");
const displayUserName = document.getElementById("display-user-name");
const displayUserEmail = document.getElementById("display-user-email");

// DOM References: Application Form (Admin Only)
const jobForm = document.getElementById("job-form");
const formHeading = document.getElementById("form-heading");
const editIdInput = document.getElementById("edit-id");
const companyInput = document.getElementById("company");
const roleInput = document.getElementById("role");
const dateInput = document.getElementById("date");
const statusInput = document.getElementById("status");
const formError = document.getElementById("form-error");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

// DOM References: Search, Filter, Table & Stats
const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const applicationList = document.getElementById("application-list");
const emptyState = document.getElementById("empty-state");
const emptySubtext = document.getElementById("empty-subtext");
const tableContainer = document.querySelector(".table-container");

const statTotal = document.getElementById("stat-total");
const statApplied = document.getElementById("stat-applied");
const statInterview = document.getElementById("stat-interview");
const statOffer = document.getElementById("stat-offer");

// Runtime State
let applications = [];
let currentUser = null;
let pendingVerification = null;
let toastTimer = null;

// Show Simulated Verification / Security Notification
function showNotification(channel, message) {
  toastChannel.textContent = channel;
  toastMessage.textContent = message;
  toastContainer.classList.remove("hidden");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastContainer.classList.add("hidden");
  }, 9000);
}

toastClose.addEventListener("click", () => {
  toastContainer.classList.add("hidden");
});

// Load & Save Applications in LocalStorage
function loadApplications() {
  const stored = localStorage.getItem(APPS_STORAGE_KEY);
  if (stored) {
    try {
      applications = JSON.parse(stored);
    } catch (error) {
      applications = [...DEFAULT_APPLICATIONS];
    }
  } else {
    applications = [...DEFAULT_APPLICATIONS];
    saveApplications();
  }
}

function saveApplications() {
  localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(applications));
}

// Switch Between Candidate & Admin Login Tabs
tabCandidate.addEventListener("click", () => {
  tabCandidate.classList.add("active");
  tabCandidate.setAttribute("aria-selected", "true");
  tabAdmin.classList.remove("active");
  tabAdmin.setAttribute("aria-selected", "false");

  candidateAuthPanel.classList.remove("hidden");
  adminAuthPanel.classList.add("hidden");
});

tabAdmin.addEventListener("click", () => {
  tabAdmin.classList.add("active");
  tabAdmin.setAttribute("aria-selected", "true");
  tabCandidate.classList.remove("active");
  tabCandidate.setAttribute("aria-selected", "false");

  adminAuthPanel.classList.remove("hidden");
  candidateAuthPanel.classList.add("hidden");
});

// Generate 6-digit OTP and trigger verification notification
function sendVerificationCode(name, contact) {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const isEmail = contact.includes("@");
  const channel = isEmail ? "EMAIL VERIFICATION" : "SMS VERIFICATION";

  pendingVerification = { name, contact, code };

  otpSentLabel.textContent = `Code sent to ${contact}`;
  otpRequestForm.classList.add("hidden");
  otpVerifyForm.classList.remove("hidden");
  otpCodeInput.value = "";
  otpError.classList.add("hidden");

  showNotification(
    channel,
    `CareerLog verification code for ${contact}: ${code}`
  );
}

// Step 1: Candidate OTP Request
otpRequestForm.addEventListener("submit", function (event) {
  event.preventDefault();
  candidateError.classList.add("hidden");

  const name = candidateNameInput.value.trim();
  const contact = contactIdentifierInput.value.trim();

  if (!name || !contact) {
    candidateError.textContent = "Please enter your full name and an email or phone number.";
    candidateError.classList.remove("hidden");
    return;
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isPhone = /^\+?[0-9\s-]{8,15}$/.test(contact);

  if (!isEmail && !isPhone) {
    candidateError.textContent = "Enter a valid email address or 10-digit mobile number.";
    candidateError.classList.remove("hidden");
    return;
  }

  sendVerificationCode(name, contact);
});

// Resend OTP
resendOtpBtn.addEventListener("click", function () {
  if (!pendingVerification) return;
  sendVerificationCode(pendingVerification.name, pendingVerification.contact);
});

// Change Email/Number
changeContactBtn.addEventListener("click", function () {
  pendingVerification = null;
  otpVerifyForm.classList.add("hidden");
  otpRequestForm.classList.remove("hidden");
  otpError.classList.add("hidden");
});

// Step 2: Verify OTP Code & Complete Login
otpVerifyForm.addEventListener("submit", function (event) {
  event.preventDefault();
  otpError.classList.add("hidden");

  if (!pendingVerification) return;

  const enteredCode = otpCodeInput.value.trim();
  if (enteredCode !== pendingVerification.code) {
    otpError.textContent = "Invalid verification code. Check the notification and try again.";
    otpError.classList.remove("hidden");
    return;
  }

  const user = {
    name: pendingVerification.name,
    contact: pendingVerification.contact,
    role: "candidate",
  };

  pendingVerification = null;
  completeSignIn(user);
});

// Chrome-Style "Continue with Gmail" Quick Account Selector
gmailOpenBtn.addEventListener("click", () => {
  gmailModalError.classList.add("hidden");
  customGmailInput.value = "";
  gmailModal.classList.remove("hidden");
});

closeGmailModal.addEventListener("click", () => {
  gmailModal.classList.add("hidden");
});

gmailModal.addEventListener("click", (event) => {
  if (event.target === gmailModal) {
    gmailModal.classList.add("hidden");
  }
});

// Direct 1-click sign in from saved Gmail account list
gmailAccountButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const name = btn.getAttribute("data-name");
    const email = btn.getAttribute("data-email");
    gmailModal.classList.add("hidden");

    showNotification(
      "GOOGLE SIGN-IN ALERT",
      `New login verified via Gmail for ${email}.`
    );

    completeSignIn({
      name,
      contact: email,
      role: "candidate",
    });
  });
});

// Custom Gmail account entry inside the chooser modal
customGmailForm.addEventListener("submit", (event) => {
  event.preventDefault();
  gmailModalError.classList.add("hidden");

  const email = customGmailInput.value.trim().toLowerCase();
  if (!email.endsWith("@gmail.com") || email.length < 11) {
    gmailModalError.textContent = "Please enter a valid @gmail.com address.";
    gmailModalError.classList.remove("hidden");
    return;
  }

  const rawName = email.split("@")[0].replace(/[._]/g, " ");
  const formattedName = rawName
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  gmailModal.classList.add("hidden");

  showNotification(
    "GOOGLE SIGN-IN ALERT",
    `New login verified via Gmail for ${email}.`
  );

  completeSignIn({
    name: formattedName,
    contact: email,
    role: "candidate",
  });
});

// Admin Login Submission
adminLoginForm.addEventListener("submit", function (event) {
  event.preventDefault();
  adminError.classList.add("hidden");

  const email = adminEmailInput.value.trim().toLowerCase();
  const password = adminPasswordInput.value.trim();

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    adminError.textContent = "Invalid admin credentials. Please check email and password.";
    adminError.classList.remove("hidden");
    return;
  }

  adminLoginForm.reset();

  showNotification(
    "ADMIN SECURITY ALERT",
    `Administrator session started for ${ADMIN_EMAIL}.`
  );

  completeSignIn({
    name: "System Admin",
    contact: ADMIN_EMAIL,
    role: "admin",
  });
});

// Persist User Session & Configure Role-Based Dashboard
function completeSignIn(user) {
  currentUser = user;
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  showDashboard(user);
}

function initAuth() {
  const savedUser = localStorage.getItem(USER_STORAGE_KEY);
  if (savedUser) {
    try {
      currentUser = JSON.parse(savedUser);
      showDashboard(currentUser);
      return;
    } catch (error) {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }
  showLogin();
}

function showLogin() {
  loginView.classList.remove("hidden");
  dashboardView.classList.add("hidden");
  otpVerifyForm.classList.add("hidden");
  otpRequestForm.classList.remove("hidden");
  otpRequestForm.reset();
}

function showDashboard(user) {
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");

  displayUserName.textContent = user.name;
  displayUserEmail.textContent = user.contact;
  userAvatar.textContent = user.name.charAt(0).toUpperCase();

  const isAdmin = user.role === "admin";

  if (isAdmin) {
    rolePill.textContent = "Admin Panel";
    rolePill.classList.add("admin-mode");
    workspaceSubtitle.textContent = "Administrator Management Console";
    readonlyNotice.classList.add("hidden");
    adminFormPanel.classList.remove("hidden");
    workspaceGrid.classList.remove("single-column");
    actionsHeader.classList.remove("hidden");
    emptySubtext.textContent = "Add a job application using the admin panel or adjust filters.";
  } else {
    rolePill.textContent = "Candidate View";
    rolePill.classList.remove("admin-mode");
    workspaceSubtitle.textContent = "Job Openings & Application Status";
    readonlyNotice.classList.remove("hidden");
    adminFormPanel.classList.add("hidden");
    workspaceGrid.classList.add("single-column");
    actionsHeader.classList.add("hidden");
    emptySubtext.textContent = "No job records match your current search or filter.";
  }

  loadApplications();
  renderApplications();
}

// Sign Out
logoutBtn.addEventListener("click", function () {
  localStorage.removeItem(USER_STORAGE_KEY);
  currentUser = null;
  resetFormState();
  showLogin();
});

// Admin CRUD Operations
jobForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (!currentUser || currentUser.role !== "admin") return;

  formError.classList.add("hidden");

  const company = companyInput.value.trim();
  const role = roleInput.value.trim();
  const date = dateInput.value;
  const status = statusInput.value;

  if (!company || !role || !date || !status) {
    formError.textContent = "All fields are required. Please complete the form.";
    formError.classList.remove("hidden");
    return;
  }

  const editId = editIdInput.value;

  if (editId) {
    const index = applications.findIndex((item) => item.id === editId);
    if (index !== -1) {
      applications[index] = {
        id: editId,
        company,
        role,
        date,
        status,
      };
    }
  } else {
    applications.unshift({
      id: Date.now().toString(),
      company,
      role,
      date,
      status,
    });
  }

  saveApplications();
  resetFormState();
  renderApplications();
});

cancelEditBtn.addEventListener("click", function () {
  resetFormState();
});

function resetFormState() {
  jobForm.reset();
  editIdInput.value = "";
  formHeading.textContent = "New Application";
  submitBtn.textContent = "Save Application";
  cancelEditBtn.classList.add("hidden");
  formError.classList.add("hidden");
}

function startEdit(id) {
  if (!currentUser || currentUser.role !== "admin") return;
  const record = applications.find((item) => item.id === id);
  if (!record) return;

  editIdInput.value = record.id;
  companyInput.value = record.company;
  roleInput.value = record.role;
  dateInput.value = record.date;
  statusInput.value = record.status;

  formHeading.textContent = "Edit Application";
  submitBtn.textContent = "Update Application";
  cancelEditBtn.classList.remove("hidden");
  formError.classList.add("hidden");
  companyInput.focus();
}

function deleteApplication(id) {
  if (!currentUser || currentUser.role !== "admin") return;
  applications = applications.filter((item) => item.id !== id);
  if (editIdInput.value === id) {
    resetFormState();
  }
  saveApplications();
  renderApplications();
}

// Update Summary Stats
function updateStats() {
  statTotal.textContent = applications.length;
  statApplied.textContent = applications.filter((a) => a.status === "Applied").length;
  statInterview.textContent = applications.filter((a) => a.status === "Interview").length;
  statOffer.textContent = applications.filter((a) => a.status === "Offer").length;
}

function formatDate(dateString) {
  if (!dateString) return "";
  const parts = dateString.split("-");
  if (parts.length !== 3) return dateString;
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  return dateObj.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Render Table Based on Role & Filters
function renderApplications() {
  updateStats();

  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;
  const isAdmin = currentUser && currentUser.role === "admin";

  const filtered = applications.filter((app) => {
    const matchesCompany = app.company.toLowerCase().includes(searchTerm);
    const matchesStatus = selectedStatus === "All" || app.status === selectedStatus;
    return matchesCompany && matchesStatus;
  });

  applicationList.innerHTML = "";

  if (filtered.length === 0) {
    tableContainer.classList.add("hidden");
    emptyState.classList.remove("hidden");
    return;
  }

  tableContainer.classList.remove("hidden");
  emptyState.classList.add("hidden");

  filtered.forEach((app) => {
    const row = document.createElement("tr");

    const companyCell = document.createElement("td");
    companyCell.className = "company-cell";
    companyCell.textContent = app.company;

    const roleCell = document.createElement("td");
    roleCell.textContent = app.role;

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(app.date);

    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `badge badge-${app.status.toLowerCase()}`;
    badge.textContent = app.status;
    statusCell.appendChild(badge);

    row.appendChild(companyCell);
    row.appendChild(roleCell);
    row.appendChild(dateCell);
    row.appendChild(statusCell);

    if (isAdmin) {
      const actionsCell = document.createElement("td");
      const actionGroup = document.createElement("div");
      actionGroup.className = "action-group";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-table";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEdit(app.id));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn-table delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => deleteApplication(app.id));

      actionGroup.appendChild(editBtn);
      actionGroup.appendChild(deleteBtn);
      actionsCell.appendChild(actionGroup);
      row.appendChild(actionsCell);
    }

    applicationList.appendChild(row);
  });
}

searchInput.addEventListener("input", renderApplications);
statusFilter.addEventListener("change", renderApplications);

// Start App
initAuth();
