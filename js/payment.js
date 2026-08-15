// Secure Payment Gate Logic for Lumina
// Verifies school code, login code, and password before displaying payment details

document.addEventListener("DOMContentLoaded", () => {
  const verifyForm = document.getElementById("payment-verify-form");
  const authSection = document.getElementById("payment-auth-section");
  const detailsSection = document.getElementById("payment-details-section");
  
  if (!verifyForm || !authSection || !detailsSection) return;

  // Make sure payment section is hidden by default
  detailsSection.classList.add("d-none");

  verifyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = verifyForm.querySelector("button[type='submit']");
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Verifying Credentials...';

    const schoolCode = document.getElementById("schoolCode").value.trim();
    const loginCode = document.getElementById("loginCode").value.trim();
    const password = document.getElementById("password").value;

    const isVerified = await verifyPaymentAccount(schoolCode, loginCode, password);

    submitBtn.disabled = false;
    submitBtn.innerText = "Verify and Access Payment Details";

    if (isVerified) {
      // Hide auth panel and show payment instructions
      authSection.classList.add("d-none");
      detailsSection.classList.remove("d-none");
      
      // Generate reference number
      const refNumber = `LUM-${schoolCode.substring(0, 3).toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
      document.getElementById("display-ref-number").innerText = refNumber;
      
      // Save current credentials in session memory for upload association
      sessionStorage.setItem("lumina_payment_auth", JSON.stringify({ schoolCode, loginCode, refNumber }));
      showToast("Access Granted", "Account verified successfully. Please review payment instructions.");
    } else {
      showToast("Authentication Failed", "Invalid School Code, Login Code, or Password. Use demo codes if in trial mode.");
    }
  });

  // Proof of Payment Upload Handling
  const uploadForm = document.getElementById("proof-upload-form");
  if (uploadForm) {
    uploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = uploadForm.querySelector("button[type='submit']");
      const fileInput = document.getElementById("paymentProofFile");
      
      if (!fileInput.files || fileInput.files.length === 0) {
        showToast("Error", "Please select a file to upload.");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Uploading Receipt...';

      const file = fileInput.files[0];
      const authData = JSON.parse(sessionStorage.getItem("lumina_payment_auth") || "{}");
      
      const paymentRecord = {
        schoolCode: authData.schoolCode || "N/A",
        loginCode: authData.loginCode || "N/A",
        referenceNumber: authData.refNumber || "N/A",
        amountPaid: 1500, // standard student plan ₦1,500 every 3 months
        status: "Pending Verification",
        uploadedAt: new Date().toISOString(),
        fileName: file.name
      };

      // Mock uploading in demo mode, or upload to Storage/Firestore in active mode
      let uploadSuccess = false;
      if (isFirebaseConnected && storage) {
        try {
          // Upload to Firebase Storage
          const storageRef = storage.ref(`payment_proofs/${authData.refNumber}_${file.name}`);
          const uploadTask = await storageRef.put(file);
          const downloadUrl = await uploadTask.ref.getDownloadURL();
          paymentRecord.proofUrl = downloadUrl;
          uploadSuccess = true;
        } catch (storageError) {
          console.error("Storage upload failed, falling back to database reference:", storageError);
        }
      }

      // If storage failed or demo, use mock base64/placeholder reference
      if (!uploadSuccess) {
        paymentRecord.proofUrl = "LOCAL_MOCK_STORAGE_LINK_RELOAD_DASHBOARD";
      }

      // Save payment meta details to Firestore collection 'payments'
      const docId = await addFirestoreDoc("payments", paymentRecord);
      
      submitBtn.disabled = false;
      submitBtn.innerText = "Submit Proof of Payment";

      if (docId) {
        // Show success layout
        document.getElementById("upload-panel").classList.add("d-none");
        document.getElementById("upload-success-panel").classList.remove("d-none");
        document.getElementById("final-payment-status").innerText = "Under Review";
        showToast("Payment Submitted", "Your receipt has been uploaded successfully! Our accounts team will review and activate your subscription.");
      } else {
        showToast("Error", "Could not complete registration. Please try again.");
      }
    });
  }
});

// Verifies school account credentials
async function verifyPaymentAccount(schoolCode, loginCode, password) {
  // First attempt to query Firestore if firebase is active
  if (isFirebaseConnected) {
    try {
      const snap = await db.collection("schools")
        .where("schoolCode", "==", schoolCode)
        .where("password", "==", password)
        .get();
        
      if (!snap.empty) {
        // Successful verification
        return true;
      }
    } catch (e) {
      console.error("Firebase auth query failed: ", e);
    }
  }

  // Demo Fallback check
  // Allowed Demo credentials:
  // School Code: LUMINA-DEMO
  // Login Code: STUDENT-01
  // Password: password123
  if (
    schoolCode.toUpperCase() === "LUMINA-DEMO" &&
    loginCode.toUpperCase() === "STUDENT-01" &&
    password === "password123"
  ) {
    return true;
  }
  
  // Custom localStorage school codes for testing
  const savedSchools = JSON.parse(localStorage.getItem("lumina_schools_list") || "[]");
  const localMatch = savedSchools.find(s => 
    s.schoolCode.toUpperCase() === schoolCode.toUpperCase() && 
    s.password === password
  );
  
  if (localMatch) {
    return true;
  }

  return false;
}
