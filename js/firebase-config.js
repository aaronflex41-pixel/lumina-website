// Firebase Configuration & Initialization for Lumina Web App
// Using Firebase CDN Compat SDKs (v10.8.0)

// TODO: Replace this placeholder config with your actual Firebase project credentials.
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

let db = null;
let auth = null;
let storage = null;
let isFirebaseConnected = false;

// Check if credentials are set
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY_HERE") {
  try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    auth = firebase.auth();
    storage = firebase.storage();
    isFirebaseConnected = true;
    console.log("Lumina Firebase: Connected successfully!");
  } catch (error) {
    console.error("Lumina Firebase: Initialization failed!", error);
  }
} else {
  console.warn("Lumina Firebase: Using placeholders. System will run in DEMO Mode with local storage fallbacks.");
}

// Fallback Mock System for offline/demo operation when Firebase is not connected
const mockDB = {
  stats: {
    schools: 12,
    students: 2450,
    questions: 184500,
    improvement: 28,
    downloads: 520,
    teachers: 98,
    centres: 15,
    exams: 4
  },
  partners: {
    jamb: "Licensing Discussions",
    waec: "Pending",
    neco: "Not Yet Available"
  },
  announcements: [
    {
      id: "ann-1",
      title: "Lumina 1.2 Released!",
      content: "We are thrilled to announce Lumina 1.2 with complete offline learning and adaptive practice questions for JAMB & WAEC candidates.",
      date: "2026-08-01",
      type: "Product Releases"
    },
    {
      id: "ann-2",
      title: "GLS Support Announced",
      content: "Global Land System (GLS) has officially announced support for Lumina's nationwide school adaptation campaign.",
      date: "2026-07-28",
      type: "Announcements"
    }
  ],
  downloads: {
    windows: "https://lumina-downloads.s3.amazonaws.com/Lumina-Setup.exe",
    macos: "https://lumina-downloads.s3.amazonaws.com/Lumina.dmg",
    android: "downloads/lumina-android.apk",
    ios: "https://apps.apple.com/app/lumina"
  },
  faqs: [
    {
      q: "How does Lumina work?",
      a: "Lumina uses an AI-powered adaptive learning engine. It analyzes your strengths and weaknesses as you answer questions, then builds a personalized learning plan that targets your weak areas to maximize study efficiency."
    },
    {
      q: "Does it work offline?",
      a: "Yes, absolutely. The student application supports offline learning. You can download practice questions, study plans, and exam materials while connected, and then study anywhere without using internet data."
    },
    {
      q: "How much does the subscription cost?",
      a: "The Student Plan costs ₦1,500 every 3 months. This includes unlimited practice, personal adaptive AI analysis, offline downloads, and progress tracking."
    },
    {
      q: "Can schools register on Lumina?",
      a: "Yes. Schools can sign up for a School Partnership. This provides teachers with a dedicated dashboard to track student performance, set assignments, and review analytics."
    }
  ],
  bookings: [
    {
      id: "demo-101",
      schoolName: "Grace Academy",
      principal: "Dr. Emmanuel Adebayo",
      learningCentre: "Bright Future Tutorial",
      email: "info@graceacademy.edu.ng",
      phone: "08012345678",
      studentPopulation: "201-500",
      address: "15 Academy Way, Ikeja, Lagos State",
      preferredDate: "2026-08-20",
      preferredTime: "10:00 AM",
      message: "We would like a full demonstration of the offline testing feature for our SS3 students.",
      source: "Demo Session Book",
      status: "Received",
      createdAt: "2026-08-14T10:30:00Z"
    },
    {
      id: "demo-102",
      schoolName: "St. Mary's International College",
      principal: "Mrs. Victoria Okon",
      learningCentre: "St. Mary Prep",
      email: "contact@stmaryscollege.sch.ng",
      phone: "08098765432",
      studentPopulation: "501-1000",
      address: "42 Heritage Road, Port Harcourt, Rivers State",
      preferredDate: "2026-08-22",
      preferredTime: "2:00 PM",
      message: "Interested in teacher dashboard and student performance tracking.",
      source: "Demo Session Book",
      status: "Received",
      createdAt: "2026-08-14T14:15:00Z"
    }
  ],
  schools_using: [
    {
      id: "sch-1",
      schoolName: "Grace Academy",
      contactPerson: "Dr. Emmanuel Adebayo",
      learningCentre: "Bright Future Tutorial",
      email: "info@graceacademy.edu.ng",
      phone: "08012345678",
      studentPopulation: "201-500",
      address: "15 Academy Way, Ikeja, Lagos State",
      source: "Demo Session Book",
      status: "Active",
      createdAt: "2026-08-14T10:30:00Z"
    },
    {
      id: "sch-2",
      schoolName: "Pinnacle Model High School",
      contactPerson: "Mr. Chukwuma Eze",
      learningCentre: "Pinnacle Learning Hub",
      email: "pinnaclehigh@gmail.com",
      phone: "08033445566",
      studentPopulation: "51-200",
      address: "8 Independence Layout, Enugu, Enugu State",
      source: "WhatsApp Message",
      status: "Active",
      createdAt: "2026-08-12T09:00:00Z"
    }
  ]
};

// Help helper function to load document
async function getFirestoreDoc(collection, docId) {
  if (isFirebaseConnected) {
    try {
      const snap = await db.collection(collection).doc(docId).get();
      if (snap.exists) return snap.data();
    } catch (e) {
      console.error(`Error reading ${collection}/${docId}:`, e);
    }
  }
  
  // Return local storage or mock data fallback
  const cached = localStorage.getItem(`lumina_${collection}_${docId}`);
  if (cached) return JSON.parse(cached);
  
  if (collection === "config" && docId === "downloads") return mockDB.downloads;
  if (collection === "config" && docId === "partners") return mockDB.partners;
  if (collection === "config" && docId === "statistics") return mockDB.stats;
  return null;
}

// Help helper to write docs
async function setFirestoreDoc(collection, docId, data) {
  localStorage.setItem(`lumina_${collection}_${docId}`, JSON.stringify(data));
  if (isFirebaseConnected) {
    try {
      await db.collection(collection).doc(docId).set(data, { merge: true });
      return true;
    } catch (e) {
      console.error(`Error writing ${collection}/${docId}:`, e);
      return false;
    }
  }
  return true;
}

// Helper to load collection lists
async function getFirestoreCollection(collectionName) {
  if (isFirebaseConnected) {
    try {
      const snapshot = await db.collection(collectionName).get();
      const list = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() });
      });
      return list;
    } catch (e) {
      console.error(`Error fetching collection ${collectionName}:`, e);
    }
  }
  
  const cached = localStorage.getItem(`lumina_col_${collectionName}`);
  if (cached) return JSON.parse(cached);
  
  if (collectionName === "announcements") return mockDB.announcements;
  if (collectionName === "faqs") return mockDB.faqs;
  if (collectionName === "bookings") return mockDB.bookings;
  if (collectionName === "schools_using") return mockDB.schools_using;
  return [];
}

// Helper to save document in collection
async function addFirestoreDoc(collectionName, data) {
  if (isFirebaseConnected) {
    try {
      const res = await db.collection(collectionName).add({
        ...data,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      return res.id;
    } catch (e) {
      console.error(`Error adding to ${collectionName}:`, e);
      return null;
    }
  }
  
  // Local mockup array push
  const current = await getFirestoreCollection(collectionName);
  const newDoc = { id: `local-${Date.now()}`, ...data, createdAt: new Date().toISOString() };
  current.push(newDoc);
  localStorage.setItem(`lumina_col_${collectionName}`, JSON.stringify(current));
  return newDoc.id;
}
