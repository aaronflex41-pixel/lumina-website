// Lumina Web App Main Script
// Handles page animations, viewport stats, forms, searchable FAQ/News, WhatsApp actions, and theme toggles

document.addEventListener("DOMContentLoaded", async () => {
  // Initialize AOS (Animate on Scroll)
  if (typeof AOS !== 'undefined') {
    AOS.init({
      duration: 800,
      once: true,
      easing: 'ease-in-out'
    });
  }

  // 1. Scroll Effect on Navbar
  const navbar = document.querySelector(".navbar-premium");
  if (navbar) {
    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        navbar.classList.add("scrolled");
      } else {
        navbar.classList.remove("scrolled");
      }
    });
  }

  // 2. Theme Toggler (Dark Mode / Light Mode)
  initTheme();

  // 3. Load Statistics & Animate Counters
  initStatsCounters();

  // 4. Partner Status Renderer (jamb, waec, neco)
  initPartnerStatuses();

  // 5. Dynamic FAQs Renderer & Search
  initFAQs();

  // 6. Dynamic News Renderer & Search
  initAnnouncements();

  // 7. Dynamic Download Links Loader
  initDownloads();

  // 8. Contact Form, Newsletter, Demo & Partnership Form Interceptor
  initForms();

  // 9. WhatsApp Click Tracker
  initWhatsAppTracking();
});

// WhatsApp Enquiries Tracker
function initWhatsAppTracking() {
  const waLinks = document.querySelectorAll('a[href*="wa.me"], a[href*="whatsapp.com"]');
  waLinks.forEach(link => {
    link.addEventListener("click", async () => {
      const waRecord = {
        schoolName: "WhatsApp Lead / Enquiry",
        contactPerson: "WhatsApp Visitor",
        source: "WhatsApp Message",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      await addFirestoreDoc("schools_using", waRecord);
    });
  });
}

// Theme Management
function initTheme() {
  const themeToggle = document.getElementById("theme-toggle");
  if (!themeToggle) return;

  const currentTheme = localStorage.getItem("lumina-theme") || "light";
  if (currentTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
  } else {
    document.body.classList.remove("dark-mode");
    themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
  }

  themeToggle.addEventListener("click", () => {
    if (document.body.classList.contains("dark-mode")) {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("lumina-theme", "light");
      themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    } else {
      document.body.classList.add("dark-mode");
      localStorage.setItem("lumina-theme", "dark");
      themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
  });
}

// Live statistics counters
async function initStatsCounters() {
  const statElements = {
    "stats-schools": "schools",
    "stats-students": "students",
    "stats-questions": "questions",
    "stats-improvement": "improvement",
    "stats-downloads": "downloads",
    "stats-teachers": "teachers",
    "stats-centres": "centres",
    "stats-exams": "exams"
  };

  const statData = await getFirestoreDoc("config", "statistics");
  if (!statData) return;

  // Set the values to html elements
  Object.keys(statElements).forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const dataKey = statElements[id];
      const targetVal = statData[dataKey] || 0;
      el.setAttribute("data-target", targetVal);
      // Format questions count nicely
      if (dataKey === "questions" || dataKey === "students") {
        el.innerText = "0";
      } else {
        el.innerText = "0";
      }
    }
  });

  // Intersection Observer to trigger counter animation
  const counterSection = document.querySelector(".statistics-section");
  if (!counterSection) {
    // If not on home page, just animate elements immediately if present
    animateCounters();
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounters();
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  observer.observe(counterSection);
}

function animateCounters() {
  const counters = document.querySelectorAll(".counter-value");
  counters.forEach(counter => {
    const target = parseInt(counter.getAttribute("data-target")) || 0;
    const speed = 200; // lower is faster
    const increment = Math.max(1, Math.ceil(target / speed));
    
    let current = 0;
    const updateCounter = () => {
      current += increment;
      if (current < target) {
        // Formatting numbers
        if (target >= 1000) {
          counter.innerText = current.toLocaleString();
        } else {
          counter.innerText = current;
        }
        setTimeout(updateCounter, 10);
      } else {
        if (target >= 1000) {
          counter.innerText = target.toLocaleString() + "+";
        } else if (counter.id === "stats-improvement") {
          counter.innerText = target + "%";
        } else {
          counter.innerText = target;
        }
      }
    };
    updateCounter();
  });
}

// Configurable Partner Statuses
async function initPartnerStatuses() {
  const partners = await getFirestoreDoc("config", "partners");
  if (!partners) return;

  const partnerKeys = ["jamb", "waec", "neco"];
  partnerKeys.forEach(key => {
    const statusTextEl = document.getElementById(`status-text-${key}`);
    const badgeEl = document.getElementById(`status-badge-${key}`);
    if (!statusTextEl || !badgeEl) return;

    const statusValue = partners[key] || "Not Yet Available";
    statusTextEl.innerText = statusValue;

    // Apply color styling based on status
    badgeEl.className = "badge p-2 ";
    if (statusValue === "Official Partner") {
      badgeEl.classList.add("bg-success");
    } else if (statusValue === "Licensing Discussions") {
      badgeEl.classList.add("bg-warning", "text-dark");
    } else if (statusValue === "Pending") {
      badgeEl.classList.add("bg-info", "text-dark");
    } else {
      badgeEl.classList.add("bg-secondary");
    }
  });
}

// Searchable FAQ
async function initFAQs() {
  const faqAccordion = document.getElementById("faq-accordion");
  const faqSearch = document.getElementById("faq-search");
  if (!faqAccordion) return;

  const faqs = await getFirestoreCollection("faqs");
  
  const renderFAQs = (filteredFaqs) => {
    faqAccordion.innerHTML = "";
    if (filteredFaqs.length === 0) {
      faqAccordion.innerHTML = `<div class="text-center py-4 text-muted">No FAQs found matching your search.</div>`;
      return;
    }

    filteredFaqs.forEach((faq, index) => {
      const faqItem = document.createElement("div");
      faqItem.className = "accordion-item border-0 mb-3 shadow-sm rounded-3 overflow-hidden";
      faqItem.innerHTML = `
        <h2 class="accordion-header" id="heading-${index}">
          <button class="accordion-button collapsed fw-semibold" type="button" data-bs-toggle="collapse" data-bs-target="#collapse-${index}" aria-expanded="false" aria-controls="collapse-${index}">
            ${faq.q}
          </button>
        </h2>
        <div id="collapse-${index}" class="accordion-collapse collapse" aria-labelledby="heading-${index}" data-bs-parent="#faq-accordion">
          <div class="accordion-body bg-light text-muted">
            ${faq.a}
          </div>
        </div>
      `;
      faqAccordion.appendChild(faqItem);
    });
  };

  renderFAQs(faqs);

  if (faqSearch) {
    faqSearch.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase();
      const filtered = faqs.filter(faq => 
        faq.q.toLowerCase().includes(query) || 
        faq.a.toLowerCase().includes(query)
      );
      renderFAQs(filtered);
    });
  }
}

// Announcements / News
async function initAnnouncements() {
  const newsList = document.getElementById("news-list");
  const newsSearch = document.getElementById("news-search");
  const newsFilter = document.getElementById("news-filter");
  if (!newsList) return;

  const announcements = await getFirestoreCollection("announcements");

  const renderNews = (filteredNews) => {
    newsList.innerHTML = "";
    if (filteredNews.length === 0) {
      newsList.innerHTML = `<div class="text-center py-5 text-muted col-12">No announcements or news articles found.</div>`;
      return;
    }

    // Sort announcements by date descending
    filteredNews.sort((a, b) => new Date(b.date) - new Date(a.date));

    filteredNews.forEach(item => {
      const col = document.createElement("div");
      col.className = "col-md-6 mb-4";
      col.innerHTML = `
        <div class="card premium-card h-100 shadow-sm border-0">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 rounded-pill">${item.type || 'Updates'}</span>
              <small class="text-muted"><i class="far fa-calendar-alt me-1"></i> ${item.date}</small>
            </div>
            <h4 class="card-title mb-3 fw-bold">${item.title}</h4>
            <p class="card-text text-muted">${item.content}</p>
          </div>
        </div>
      `;
      newsList.appendChild(col);
    });
  };

  renderNews(announcements);

  const filterNews = () => {
    const query = newsSearch ? newsSearch.value.toLowerCase() : "";
    const filter = newsFilter ? newsFilter.value : "All";

    const filtered = announcements.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(query) || item.content.toLowerCase().includes(query);
      const matchesCategory = filter === "All" || item.type === filter;
      return matchesSearch && matchesCategory;
    });

    renderNews(filtered);
  };

  if (newsSearch) newsSearch.addEventListener("input", filterNews);
  if (newsFilter) newsFilter.addEventListener("change", filterNews);
}

// Download links config integration
async function initDownloads() {
  const downloads = await getFirestoreDoc("config", "downloads");
  if (!downloads) return;

  const platforms = ["windows", "macos", "android", "ios"];
  platforms.forEach(platform => {
    const linkEl = document.getElementById(`download-link-${platform}`);
    if (linkEl) {
      linkEl.href = downloads[platform] || "#";
      // Log download count in Firestore when clicked (optional analytics event)
      linkEl.addEventListener("click", () => {
        incrementDownloadAnalytics(platform);
      });
    }
  });
}

async function incrementDownloadAnalytics(platform) {
  // If firebase is connected, increment download count in config statistics
  const currentStats = await getFirestoreDoc("config", "statistics");
  if (currentStats) {
    currentStats.downloads = (currentStats.downloads || 0) + 1;
    await setFirestoreDoc("config", "statistics", currentStats);
  }
}

// Client forms submissions (demo booking, partnerships, contact, newsletter)
function initForms() {
  // 1. Book Demo
  const bookDemoForm = document.getElementById("book-demo-form");
  if (bookDemoForm) {
    bookDemoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = bookDemoForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Submitting...';

      const data = {
        schoolName: document.getElementById("schoolName").value.trim(),
        principal: document.getElementById("principal").value.trim(),
        learningCentre: document.getElementById("learningCentre") ? document.getElementById("learningCentre").value.trim() : "",
        email: document.getElementById("email").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        address: document.getElementById("address").value.trim(),
        studentPopulation: document.getElementById("studentPopulation").value,
        preferredDate: document.getElementById("preferredDate").value,
        preferredTime: document.getElementById("preferredTime").value,
        message: document.getElementById("message") ? document.getElementById("message").value.trim() : "",
        source: "Demo Session Book",
        status: "Pending",
        createdAt: new Date().toISOString()
      };

      const docId = await addFirestoreDoc("bookings", data);

      // Register in schools using software collection
      const schoolRecord = {
        schoolName: data.schoolName,
        contactPerson: data.principal,
        learningCentre: data.learningCentre,
        email: data.email,
        phone: data.phone,
        address: data.address,
        studentPopulation: data.studentPopulation,
        source: "Demo Session Book",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      await addFirestoreDoc("schools_using", schoolRecord);

      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-calendar-check me-2"></i>Submit Demo Request';

      if (docId) {
        showToast("Success", "Your demo request has been recorded! Opening WhatsApp to chat with Admin...");
        
        // Build prefilled WhatsApp message
        const waNumber = "2348028079608";
        let waMsg = `*NEW DEMO SESSION BOOKING REQUEST*\n\n`;
        waMsg += `🏫 *School / Institution Name:* ${data.schoolName}\n`;
        waMsg += `👤 *Principal / Contact Person:* ${data.principal}\n`;
        if (data.learningCentre) waMsg += `📚 *Learning Centre:* ${data.learningCentre}\n`;
        waMsg += `✉️ *Email Address:* ${data.email}\n`;
        waMsg += `📞 *Phone Number:* ${data.phone}\n`;
        waMsg += `👥 *Student Population:* ${data.studentPopulation}\n`;
        waMsg += `📍 *School / Centre Address:* ${data.address}\n`;
        waMsg += `📅 *Preferred Demo Date:* ${data.preferredDate}\n`;
        waMsg += `⏰ *Preferred Time:* ${data.preferredTime}\n`;
        if (data.message) waMsg += `📝 *Additional Information:* ${data.message}\n`;

        const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(waMsg)}`;
        
        // Open WhatsApp window
        setTimeout(() => {
          window.open(waUrl, "_blank");
        }, 800);

        bookDemoForm.reset();
      } else {
        showToast("Error", "Something went wrong. Please check your connection and try again.");
      }
    });
  }

  // 2. Partnership Request
  const partnerForm = document.getElementById("partnership-form");
  if (partnerForm) {
    partnerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = partnerForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Submitting...';

      const data = {
        schoolName: document.getElementById("partnerSchoolName").value,
        schoolCode: document.getElementById("partnerSchoolCode").value || "N/A",
        contactPerson: document.getElementById("partnerContact").value,
        email: document.getElementById("partnerEmail").value,
        phone: document.getElementById("partnerPhone").value,
        address: document.getElementById("partnerAddress").value,
        institutionType: document.getElementById("partnerType").value,
        studentPopulation: document.getElementById("partnerPopulation").value,
        message: document.getElementById("partnerMessage").value
      };

      const docId = await addFirestoreDoc("partnerships", data);
      submitBtn.disabled = false;
      submitBtn.innerText = "Submit Partnership Application";

      if (docId) {
        showToast("Success", "Partnership application received. Our partnership managers will review it.");
        partnerForm.reset();
      } else {
        showToast("Error", "Submission failed. Please check network connectivity.");
      }
    });
  }

  // 3. Contact Form
  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = contactForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending...';

      const data = {
        name: document.getElementById("contactName").value,
        email: document.getElementById("contactEmail").value,
        subject: document.getElementById("contactSubject").value,
        message: document.getElementById("contactMessage").value
      };

      const docId = await addFirestoreDoc("contacts", data);
      submitBtn.disabled = false;
      submitBtn.innerText = "Send Message";

      if (docId) {
        showToast("Success", "Your message was sent! We will respond within 24 hours.");
        contactForm.reset();
      } else {
        showToast("Error", "Could not send message. Please try again.");
      }
    });
  }

  // 4. Newsletter forms (footer / body)
  const newsletterForm = document.getElementById("newsletter-form");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector("input[type='email']");
      const submitBtn = newsletterForm.querySelector("button[type='submit']");
      submitBtn.disabled = true;
      
      const data = { email: emailInput.value };
      const docId = await addFirestoreDoc("newsletters", data);
      
      submitBtn.disabled = false;
      if (docId) {
        showToast("Success", "Thank you for subscribing to Lumina Updates!");
        emailInput.value = "";
      } else {
        showToast("Error", "Could not subscribe email. Please try again.");
      }
    });
  }
}

// Custom Premium Toast / Dialog notifier
function showToast(title, message) {
  // Create toast container if not exists
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container position-fixed bottom-0 end-0 p-3";
    container.style.zIndex = "1060";
    document.body.appendChild(container);
  }

  const toastId = `toast-${Date.now()}`;
  const toastHtml = `
    <div id="${toastId}" class="toast glass-panel" role="alert" aria-live="assertive" aria-atomic="true" data-bs-delay="4000">
      <div class="toast-header border-bottom-0 bg-transparent text-dark">
        <i class="fas fa-info-circle text-primary me-2"></i>
        <strong class="me-auto font-heading">${title}</strong>
        <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
      <div class="toast-body text-muted">
        ${message}
      </div>
    </div>
  `;
  container.insertAdjacentHTML("beforeend", toastHtml);
  
  const toastEl = document.getElementById(toastId);
  const toast = new bootstrap.Toast(toastEl);
  toast.show();
  
  // Cleanup after hidden
  toastEl.addEventListener("hidden.bs.toast", () => {
    toastEl.remove();
  });
}
