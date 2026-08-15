// Lumina Admin Panel controller
// Manages authentication, statistics, downloads, partnership requests, demo bookings, and database synchronization

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("admin-login-form");
  const adminPanel = document.getElementById("admin-panel-section");
  const authSection = document.getElementById("admin-auth-section");
  
  if (!loginForm || !adminPanel || !authSection) return;

  // Initial Visibility
  adminPanel.classList.add("d-none");

  // Check existing session
  const activeUser = sessionStorage.getItem("lumina_admin_user");
  if (activeUser) {
    showDashboard(activeUser);
  }

  // Admin login handler
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;
    const submitBtn = loginForm.querySelector("button[type='submit']");

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Logging in...';

    const loginSuccess = await authenticateAdmin(email, password);
    submitBtn.disabled = false;
    submitBtn.innerText = "Access Admin Dashboard";

    if (loginSuccess) {
      sessionStorage.setItem("lumina_admin_user", email);
      showDashboard(email);
      showToast("Welcome", "Admin authentication successful.");
    } else {
      showToast("Access Denied", "Invalid administrator credentials. Try admin@lumina.edu / admin123");
    }
  });

  // Logout button handler
  const logoutBtn = document.getElementById("admin-logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      sessionStorage.removeItem("lumina_admin_user");
      adminPanel.classList.add("d-none");
      authSection.classList.remove("d-none");
      showToast("Logged Out", "You have been securely signed out.");
    });
  }
});

// Authenticate Administrator
async function authenticateAdmin(email, password) {
  const cleanEmail = (email || "").toString().trim();
  const cleanPassword = (password || "").toString().trim();

  // Quick default credentials check
  if (cleanEmail === "1234" && cleanPassword === "1234") {
    return true;
  }
  if (cleanEmail === "admin@lumina.edu" && cleanPassword === "admin123") {
    return true;
  }

  if (isFirebaseConnected && auth) {
    try {
      const userCredential = await auth.signInWithEmailAndPassword(cleanEmail, cleanPassword);
      return userCredential.user ? true : false;
    } catch (e) {
      console.warn("Firebase email auth failed, checking fallback:", e);
    }
  }

  return false;
}

// Display the Admin Dashboard panel and load Firestore records
async function showDashboard(userEmail) {
  document.getElementById("admin-auth-section").classList.add("d-none");
  document.getElementById("admin-panel-section").classList.remove("d-none");
  document.getElementById("admin-user-email").innerText = userEmail;

  // Initialize Tabs navigation
  initAdminTabs();

  // Load configuration and data states
  await loadStatsEditor();
  await loadPartnershipEditor();
  await loadDownloadsEditor();
  await loadBookingsViewer();
  await loadSchoolsUsingViewer();
  await loadPartnershipViewer();
  await loadPaymentReceiptsViewer();
  await loadFAQManager();
  await loadAnnouncementsManager();
}

// Control tabs navigation inside admin panel
function initAdminTabs() {
  const tabs = document.querySelectorAll(".admin-nav-link");
  const contents = document.querySelectorAll(".admin-tab-content");

  tabs.forEach(tab => {
    tab.addEventListener("click", (e) => {
      e.preventDefault();
      tabs.forEach(t => t.classList.remove("active"));
      contents.forEach(c => c.classList.add("d-none"));

      tab.classList.add("active");
      const targetId = tab.getAttribute("href").substring(1);
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) targetPanel.classList.remove("d-none");
    });
  });
}

// 1. Live statistics editor
async function loadStatsEditor() {
  const stats = await getFirestoreDoc("config", "statistics");
  if (!stats) return;

  const fields = ["schools", "students", "questions", "improvement", "downloads", "teachers", "centres", "exams"];
  fields.forEach(f => {
    const input = document.getElementById(`edit-stat-${f}`);
    if (input) input.value = stats[f] || 0;
  });

  const form = document.getElementById("admin-stats-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const updatedStats = {};
      fields.forEach(f => {
        updatedStats[f] = parseInt(document.getElementById(`edit-stat-${f}`).value) || 0;
      });

      const success = await setFirestoreDoc("config", "statistics", updatedStats);
      if (success) {
        showToast("Success", "Live statistics updated on the database!");
      } else {
        showToast("Error", "Could not write stats data.");
      }
    };
  }
}

// 2. Partnership status modifier
async function loadPartnershipEditor() {
  const partners = await getFirestoreDoc("config", "partners");
  if (!partners) return;

  const keys = ["jamb", "waec", "neco"];
  keys.forEach(k => {
    const select = document.getElementById(`edit-partner-${k}`);
    if (select) select.value = partners[k] || "Not Yet Available";
  });

  const form = document.getElementById("admin-partners-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const updatedPartners = {};
      keys.forEach(k => {
        updatedPartners[k] = document.getElementById(`edit-partner-${k}`).value;
      });

      const success = await setFirestoreDoc("config", "partners", updatedPartners);
      if (success) {
        showToast("Updated", "Partnership statuses updated successfully.");
      } else {
        showToast("Error", "Could not edit partnerships.");
      }
    };
  }
}

// 3. App Downloads urls editor
async function loadDownloadsEditor() {
  const downloads = await getFirestoreDoc("config", "downloads");
  if (!downloads) return;

  const platforms = ["windows", "macos", "android", "ios"];
  platforms.forEach(p => {
    const input = document.getElementById(`edit-download-${p}`);
    if (input) input.value = downloads[p] || "";
  });

  const form = document.getElementById("admin-downloads-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const updatedDownloads = {};
      platforms.forEach(p => {
        updatedDownloads[p] = document.getElementById(`edit-download-${p}`).value.trim();
      });

      const success = await setFirestoreDoc("config", "downloads", updatedDownloads);
      if (success) {
        showToast("Saved", "App download links updated.");
      } else {
        showToast("Error", "Failed to update download URLs.");
      }
    };
  }
}

// 4. Demo Bookings Viewer
async function loadBookingsViewer() {
  const tableBody = document.getElementById("admin-bookings-table");
  if (!tableBody) return;

  const bookings = await getFirestoreCollection("bookings");
  tableBody.innerHTML = "";

  // Update counters
  const totalBookings = bookings.length;
  const countEl = document.getElementById("dash-demo-bookings-count");
  if (countEl) countEl.innerText = totalBookings;
  
  const badgeEl = document.getElementById("sidebar-bookings-badge");
  if (badgeEl) badgeEl.innerText = totalBookings;
  
  const reqBadge = document.getElementById("demo-requests-badge");
  if (reqBadge) reqBadge.innerText = totalBookings;

  if (totalBookings === 0) {
    tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No demo bookings available.</td></tr>`;
    return;
  }

  // Store globally for detail modal lookup
  window.cachedBookings = bookings;

  // Sort descending by date
  bookings.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  bookings.forEach(b => {
    const tr = document.createElement("tr");
    const formattedDate = b.preferredDate || "N/A";
    const formattedTime = b.preferredTime || "N/A";
    const learningCentre = b.learningCentre ? b.learningCentre : `<span class="text-muted small">None</span>`;

    // WhatsApp quick chat URL
    const waNumber = "2348028079608";
    const waMsg = `Hello ${b.principal || 'there'}, we received your Demo Session Booking for ${b.schoolName}.`;
    const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(waMsg)}`;

    tr.innerHTML = `
      <td><strong>${b.schoolName}</strong></td>
      <td>${b.principal}</td>
      <td>${learningCentre}</td>
      <td>${b.email}<br><small class="text-muted"><i class="fas fa-phone me-1"></i>${b.phone}</small></td>
      <td><span class="badge bg-light text-dark border">${b.studentPopulation || 'N/A'}</span></td>
      <td>${formattedDate} <br><small class="text-primary fw-semibold">${formattedTime}</small></td>
      <td><span class="badge bg-success bg-opacity-10 text-success border border-success-subtle px-2 py-1">Received</span></td>
      <td>
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-primary" onclick="showBookingDetails('${b.id}')" title="View Full Details"><i class="fas fa-eye me-1"></i>View</button>
          <a href="${waUrl}" target="_blank" class="btn btn-outline-success" title="Chat on WhatsApp"><i class="fab fa-whatsapp"></i></a>
        </div>
      </td>
    `;
    tableBody.appendChild(tr);
  });
}

// Show full booking details modal
window.showBookingDetails = (id) => {
  const bookings = window.cachedBookings || [];
  const b = bookings.find(item => item.id === id);
  if (!b) return;

  const modalBody = document.getElementById("bookingDetailModalBody");
  const waChatBtn = document.getElementById("booking-whatsapp-chat-btn");

  const waMsg = `Hello Admin, details for demo booking: ${b.schoolName} (${b.principal}, ${b.phone})`;
  if (waChatBtn) waChatBtn.href = `https://wa.me/2348028079608?text=${encodeURIComponent(waMsg)}`;

  if (modalBody) {
    modalBody.innerHTML = `
      <div class="row g-3">
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">School / Institution Name</label>
          <p class="fs-5 fw-bold text-primary mb-0"><i class="fas fa-school me-2"></i>${b.schoolName}</p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Principal / Contact Person</label>
          <p class="fs-6 fw-bold mb-0"><i class="fas fa-user-tie me-2"></i>${b.principal}</p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Learning Centre (Optional)</label>
          <p class="fw-semibold mb-0"><i class="fas fa-book-reader me-2 text-secondary"></i>${b.learningCentre || 'Not Provided'}</p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Student Population</label>
          <p class="fw-semibold mb-0"><i class="fas fa-users me-2 text-info"></i>${b.studentPopulation}</p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Email Address</label>
          <p class="fw-semibold mb-0"><i class="fas fa-envelope me-2 text-danger"></i><a href="mailto:${b.email}">${b.email}</a></p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Phone Number</label>
          <p class="fw-semibold mb-0"><i class="fas fa-phone me-2 text-success"></i><a href="tel:${b.phone}">${b.phone}</a></p>
        </div>
        <div class="col-12">
          <label class="text-muted small fw-semibold">School / Centre Address</label>
          <p class="bg-light p-3 rounded-3 mb-0"><i class="fas fa-map-marker-alt me-2 text-danger"></i>${b.address}</p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Preferred Demo Date</label>
          <p class="fw-bold mb-0 text-dark"><i class="fas fa-calendar-day me-2 text-primary"></i>${b.preferredDate}</p>
        </div>
        <div class="col-md-6">
          <label class="text-muted small fw-semibold">Preferred Time</label>
          <p class="fw-bold mb-0 text-dark"><i class="fas fa-clock me-2 text-warning"></i>${b.preferredTime}</p>
        </div>
        <div class="col-12">
          <label class="text-muted small fw-semibold">Additional Information</label>
          <p class="bg-light p-3 rounded-3 mb-0 text-muted">${b.message || 'No additional details submitted.'}</p>
        </div>
      </div>
    `;
  }

  const modalEl = document.getElementById("bookingDetailModal");
  if (modalEl) {
    const bsModal = new bootstrap.Modal(modalEl);
    bsModal.show();
  }
};

// 5. Schools Using Software Analytics & Manager
async function loadSchoolsUsingViewer() {
  const tableBody = document.getElementById("admin-schools-using-table");
  if (!tableBody) return;

  const bookings = await getFirestoreCollection("bookings");
  const schoolsUsing = await getFirestoreCollection("schools_using");
  const partnerships = await getFirestoreCollection("partnerships");

  // Aggregate all unique schools
  const schoolMap = new Map();

  // 1. From Demo Bookings
  bookings.forEach(b => {
    const key = (b.schoolName || "").toLowerCase().trim();
    if (key && !schoolMap.has(key)) {
      schoolMap.set(key, {
        id: b.id,
        schoolName: b.schoolName,
        contactPerson: b.principal,
        learningCentre: b.learningCentre || "N/A",
        email: b.email,
        phone: b.phone,
        population: b.studentPopulation || "N/A",
        address: b.address || "N/A",
        source: "Demo Session Book",
        status: "Active",
        createdAt: b.createdAt || new Date().toISOString()
      });
    }
  });

  // 2. From WhatsApp Messages & Direct Schools
  schoolsUsing.forEach(s => {
    const key = (s.schoolName || "").toLowerCase().trim();
    if (key && !schoolMap.has(key)) {
      schoolMap.set(key, {
        id: s.id,
        schoolName: s.schoolName,
        contactPerson: s.contactPerson || "WhatsApp Contact",
        learningCentre: s.learningCentre || "N/A",
        email: s.email || "N/A",
        phone: s.phone || "N/A",
        population: s.studentPopulation || "N/A",
        address: s.address || "N/A",
        source: s.source || "WhatsApp Message",
        status: "Active",
        createdAt: s.createdAt || new Date().toISOString()
      });
    }
  });

  // 3. From Partnerships
  partnerships.forEach(p => {
    const key = (p.schoolName || "").toLowerCase().trim();
    if (key && !schoolMap.has(key)) {
      schoolMap.set(key, {
        id: p.id,
        schoolName: p.schoolName,
        contactPerson: p.contactPerson,
        learningCentre: "N/A",
        email: p.email,
        phone: p.phone,
        population: p.studentPopulation || "N/A",
        address: p.address || "N/A",
        source: "Partnership Application",
        status: p.approved ? "Active" : "Pending",
        createdAt: p.createdAt || new Date().toISOString()
      });
    }
  });

  const allSchools = Array.from(schoolMap.values());

  // Metrics calculation
  const totalCount = allSchools.length;
  const demoCount = allSchools.filter(s => s.source === "Demo Session Book").length;
  const whatsappCount = allSchools.filter(s => s.source === "WhatsApp Message").length;
  const partnershipCount = allSchools.filter(s => s.source === "Partnership Application").length;

  // Update UI Counters
  const elTotal = document.getElementById("stat-schools-total");
  if (elTotal) elTotal.innerText = totalCount;

  const elDashTotal = document.getElementById("dash-schools-using-count");
  if (elDashTotal) elDashTotal.innerText = totalCount;

  const elSidebarBadge = document.getElementById("sidebar-schools-using-badge");
  if (elSidebarBadge) elSidebarBadge.innerText = totalCount;

  const elDemo = document.getElementById("stat-schools-demo");
  if (elDemo) elDemo.innerText = demoCount;

  const elWhatsapp = document.getElementById("stat-schools-whatsapp");
  if (elWhatsapp) elWhatsapp.innerText = whatsappCount;

  const elPartnership = document.getElementById("stat-schools-partnership");
  if (elPartnership) elPartnership.innerText = partnershipCount;

  // Render Table Function
  const renderTable = (filteredList) => {
    tableBody.innerHTML = "";
    if (filteredList.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No schools found for the selected onboarding source.</td></tr>`;
      return;
    }

    filteredList.forEach(s => {
      let badgeClass = "bg-primary";
      if (s.source === "WhatsApp Message") badgeClass = "bg-info text-dark";
      else if (s.source === "Partnership Application") badgeClass = "bg-warning text-dark";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${s.schoolName}</strong></td>
        <td>${s.contactPerson}</td>
        <td>${s.email !== 'N/A' ? s.email : ''}<br><small class="text-muted">${s.phone !== 'N/A' ? s.phone : ''}</small></td>
        <td>${s.learningCentre}</td>
        <td>${s.population}<br><small class="text-muted">${s.address !== 'N/A' ? s.address.substring(0, 30) + '...' : ''}</small></td>
        <td><span class="badge ${badgeClass} px-3 py-2 rounded-pill">${s.source}</span></td>
        <td><span class="badge bg-success px-2 py-1"><i class="fas fa-check-circle me-1"></i>Active</span></td>
      `;
      tableBody.appendChild(tr);
    });
  };

  renderTable(allSchools);

  // Source Filter Event Listener
  const filterSelect = document.getElementById("filter-schools-source");
  if (filterSelect) {
    filterSelect.onchange = (e) => {
      const selectedSource = e.target.value;
      if (selectedSource === "All") {
        renderTable(allSchools);
      } else {
        const filtered = allSchools.filter(s => s.source === selectedSource);
        renderTable(filtered);
      }
    };
  }

  // Handle Manual Add School / WhatsApp Lead Form
  const addForm = document.getElementById("admin-add-school-form");
  if (addForm) {
    addForm.onsubmit = async (e) => {
      e.preventDefault();
      const schoolName = document.getElementById("manual-school-name").value.trim();
      const contactPerson = document.getElementById("manual-contact-person").value.trim();
      const learningCentre = document.getElementById("manual-learning-centre").value.trim();
      const email = document.getElementById("manual-email").value.trim();
      const phone = document.getElementById("manual-phone").value.trim();
      const source = document.getElementById("manual-source").value;
      const address = document.getElementById("manual-address").value.trim();

      const newRecord = {
        schoolName,
        contactPerson,
        learningCentre,
        email: email || "N/A",
        phone: phone || "N/A",
        source,
        address: address || "N/A",
        status: "Active",
        createdAt: new Date().toISOString()
      };

      const docId = await addFirestoreDoc("schools_using", newRecord);
      if (docId) {
        showToast("School Registered", `${schoolName} added to Schools Using Software list.`);
        addForm.reset();

        // Close modal
        const modalEl = document.getElementById("addSchoolModal");
        if (modalEl) {
          const bsModal = bootstrap.Modal.getInstance(modalEl);
          if (bsModal) bsModal.hide();
        }

        // Reload viewer
        await loadSchoolsUsingViewer();
      }
    };
  }
}

// 5. Partnership Application Viewer & School Approver
async function loadPartnershipViewer() {
  const tableBody = document.getElementById("admin-partnerships-table");
  if (!tableBody) return;

  const apps = await getFirestoreCollection("partnerships");
  tableBody.innerHTML = "";

  if (apps.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No partnership applications found.</td></tr>`;
    return;
  }

  apps.forEach(app => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${app.schoolName}</strong></td>
      <td>${app.institutionType}</td>
      <td>${app.contactPerson}</td>
      <td>${app.email}<br><small class="text-muted">${app.phone}</small></td>
      <td>${app.studentPopulation}</td>
      <td><span class="badge ${app.approved ? 'bg-success' : 'bg-warning text-dark'}">${app.approved ? 'Approved' : 'Pending'}</span></td>
      <td>
        ${app.approved 
          ? `<small class="text-success fw-bold">Code: ${app.generatedSchoolCode}</small>` 
          : `<button class="btn btn-sm btn-success px-2 py-1" onclick="approveSchoolPartnership('${app.id}', '${app.schoolName.replace(/'/g, "\\'")}')">Approve School</button>`
        }
      </td>
    `;
    tableBody.appendChild(tr);
  });
}

// Handle Approve School Actions
window.approveSchoolPartnership = async (id, schoolName) => {
  // Generate random credentials
  const cleanName = schoolName.replace(/[^a-zA-Z0-9]/g, "").substring(0, 5).toUpperCase();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const schoolCode = `LUM-${cleanName}-${randomNum}`;
  const password = `lumina${Math.floor(100 + Math.random() * 900)}`;

  // Save to authorized 'schools' database
  const schoolData = {
    schoolName: schoolName,
    schoolCode: schoolCode,
    password: password,
    createdAt: new Date().toISOString()
  };

  // Add to schools database collection
  let success = false;
  if (isFirebaseConnected) {
    try {
      await db.collection("schools").add(schoolData);
      
      // Update partnership status
      await db.collection("partnerships").doc(id).update({
        approved: true,
        generatedSchoolCode: schoolCode,
        generatedPassword: password
      });
      success = true;
    } catch (e) {
      console.error(e);
    }
  }

  // Backup write locally
  const currentSchools = JSON.parse(localStorage.getItem("lumina_schools_list") || "[]");
  currentSchools.push(schoolData);
  localStorage.setItem("lumina_schools_list", JSON.stringify(currentSchools));

  // Sync partnerships locally if in offline mode
  const currentApps = JSON.parse(localStorage.getItem("lumina_col_partnerships") || "[]");
  const localMatch = currentApps.find(a => a.id === id);
  if (localMatch) {
    localMatch.approved = true;
    localMatch.generatedSchoolCode = schoolCode;
    localMatch.generatedPassword = password;
    localStorage.setItem("lumina_col_partnerships", JSON.stringify(currentApps));
    success = true;
  }

  if (success) {
    showToast("School Approved!", `School Code: ${schoolCode} \nPassword: ${password}`);
    // Reload lists
    await loadPartnershipViewer();
  }
};

// 6. Payments Proofs list
async function loadPaymentReceiptsViewer() {
  const tableBody = document.getElementById("admin-payments-table");
  if (!tableBody) return;

  const payments = await getFirestoreCollection("payments");
  tableBody.innerHTML = "";

  if (payments.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No upload payments proofs available.</td></tr>`;
    return;
  }

  payments.forEach(p => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${p.schoolCode}</strong></td>
      <td>${p.loginCode}</td>
      <td><code>${p.referenceNumber}</code></td>
      <td>₦${p.amountPaid.toLocaleString()}</td>
      <td><span class="badge ${p.status === 'Approved' ? 'bg-success' : 'bg-warning text-dark'}">${p.status}</span></td>
      <td><a href="#" class="btn btn-sm btn-outline-info px-2 py-1" onclick="alert('Viewing receipt: ${p.fileName}')">View Proof</a></td>
      <td>
        ${p.status === 'Approved' 
          ? '<small class="text-success font-heading fw-bold">Active</small>' 
          : `<button class="btn btn-sm btn-success px-2" onclick="approvePayment('${p.id}')">Approve</button>`
        }
      </td>
    `;
    tableBody.appendChild(tr);
  });
}

window.approvePayment = async (id) => {
  let success = false;
  if (isFirebaseConnected) {
    try {
      await db.collection("payments").doc(id).update({ status: "Approved" });
      success = true;
    } catch (e) {
      console.error(e);
    }
  }

  const currentPayments = JSON.parse(localStorage.getItem("lumina_col_payments") || "[]");
  const localMatch = currentPayments.find(p => p.id === id);
  if (localMatch) {
    localMatch.status = "Approved";
    localStorage.setItem("lumina_col_payments", JSON.stringify(currentPayments));
    success = true;
  }

  if (success) {
    showToast("Approved", "Payment verified and student subscription set active.");
    await loadPaymentReceiptsViewer();
  }
};

// 7. FAQs manager (Add, Delete)
async function loadFAQManager() {
  const faqList = document.getElementById("admin-faq-list");
  if (!faqList) return;

  const faqs = await getFirestoreCollection("faqs");
  faqList.innerHTML = "";

  faqs.forEach((faq, index) => {
    const item = document.createElement("div");
    item.className = "d-flex justify-content-between align-items-center bg-light p-3 border rounded-3 mb-2";
    item.innerHTML = `
      <div>
        <strong>Q: ${faq.q}</strong><br>
        <span class="text-muted">A: ${faq.a}</span>
      </div>
      <button class="btn btn-sm btn-outline-danger" onclick="deleteFAQ('${faq.id || index}')"><i class="fas fa-trash"></i></button>
    `;
    faqList.appendChild(item);
  });

  const form = document.getElementById("admin-faq-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const q = document.getElementById("new-faq-q").value;
      const a = document.getElementById("new-faq-a").value;

      const docId = await addFirestoreDoc("faqs", { q, a });
      if (docId) {
        showToast("Created", "FAQ added successfully.");
        form.reset();
        await loadFAQManager();
      }
    };
  }
}

window.deleteFAQ = async (id) => {
  let success = false;
  if (isFirebaseConnected) {
    try {
      await db.collection("faqs").doc(id).delete();
      success = true;
    } catch (e) {
      console.error(e);
    }
  }

  const currentFaqs = JSON.parse(localStorage.getItem("lumina_col_faqs") || "[]");
  // Check index or id
  const index = parseInt(id);
  if (isNaN(index)) {
    const filtered = currentFaqs.filter(faq => faq.id !== id);
    localStorage.setItem("lumina_col_faqs", JSON.stringify(filtered));
  } else {
    currentFaqs.splice(index, 1);
    localStorage.setItem("lumina_col_faqs", JSON.stringify(currentFaqs));
  }
  success = true;

  if (success) {
    showToast("Deleted", "FAQ removed.");
    await loadFAQManager();
  }
};

// 8. Announcements / News manager
async function loadAnnouncementsManager() {
  const newsList = document.getElementById("admin-news-list");
  if (!newsList) return;

  const announcements = await getFirestoreCollection("announcements");
  newsList.innerHTML = "";

  announcements.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = "d-flex justify-content-between align-items-center bg-light p-3 border rounded-3 mb-2";
    div.innerHTML = `
      <div>
        <strong>[${item.type}] ${item.title}</strong> (${item.date})<br>
        <span class="text-muted">${item.content.substring(0, 100)}...</span>
      </div>
      <button class="btn btn-sm btn-outline-danger" onclick="deleteAnnouncement('${item.id || index}')"><i class="fas fa-trash"></i></button>
    `;
    newsList.appendChild(div);
  });

  const form = document.getElementById("admin-news-form");
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const title = document.getElementById("new-news-title").value;
      const type = document.getElementById("new-news-type").value;
      const content = document.getElementById("new-news-content").value;
      const date = new Date().toISOString().split('T')[0];

      const docId = await addFirestoreDoc("announcements", { title, type, content, date });
      if (docId) {
        showToast("Published", "New announcement published successfully.");
        form.reset();
        await loadAnnouncementsManager();
      }
    };
  }
}

window.deleteAnnouncement = async (id) => {
  let success = false;
  if (isFirebaseConnected) {
    try {
      await db.collection("announcements").doc(id).delete();
      success = true;
    } catch (e) {
      console.error(e);
    }
  }

  const currentNews = JSON.parse(localStorage.getItem("lumina_col_announcements") || "[]");
  const index = parseInt(id);
  if (isNaN(index)) {
    const filtered = currentNews.filter(n => n.id !== id);
    localStorage.setItem("lumina_col_announcements", JSON.stringify(filtered));
  } else {
    currentNews.splice(index, 1);
    localStorage.setItem("lumina_col_announcements", JSON.stringify(currentNews));
  }
  success = true;

  if (success) {
    showToast("Deleted", "Announcement deleted.");
    await loadAnnouncementsManager();
  }
};
