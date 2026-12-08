"use strict";

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz-a4GcQ1_nFgkigFix9pJBwuPwF4UPC3kqOjmW3CeHQqIabZSXLNStRa_H4QXRXvAQ/exec";

const form = document.getElementById("hireForm");
const submitButton = document.getElementById("submitButton");
const submitHint = document.getElementById("submitHint");
const progressBar = document.getElementById("progressBar");
const progressPercent = document.getElementById("progressPercent");
const countrySelect = document.getElementById("country");
const phoneInput = document.getElementById("phone");
const phonePrefix = document.getElementById("phonePrefix");
const roleSelect = document.getElementById("role");
const salaryInput = document.getElementById("salary");
const offerRole = document.getElementById("offerRole");
const offerSalary = document.getElementById("offerSalary");
const successCard = document.getElementById("successCard");
const successRole = document.getElementById("successRole");
const successSalary = document.getElementById("successSalary");
const newRequestButton = document.getElementById("newRequest");
const requiredFields = [...form.querySelectorAll("[required]")];
const countryDialCodes = {
    India: "+91",
    Russia: "+7",
    "United Kingdom": "+44",
    "United States": "+1",
    Qatar: "+974",
    "United Arab Emirates": "+971"
};

function createSubmissionId() {
    return window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function postHireRequestAndWaitForConfirmation(payload) {
    const submissionId = createSubmissionId();
    payload.set("submissionId", submissionId);

    const frameName = `hire-response-${submissionId}`;
    const responseFrame = document.createElement("iframe");
    responseFrame.name = frameName;
    responseFrame.title = "Hiring request submission response";
    responseFrame.hidden = true;

    const postForm = document.createElement("form");
    postForm.method = "POST";
    postForm.action = GOOGLE_SCRIPT_URL;
    postForm.target = frameName;
    postForm.hidden = true;

    payload.forEach((value, key) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        postForm.appendChild(input);
    });

    document.body.append(responseFrame, postForm);

    return new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => {
            cleanup();
            reject(new Error("No confirmation received. The request may still have been saved; please check before submitting again."));
        }, 20000);

        function cleanup() {
            clearTimeout(timeoutId);
            window.removeEventListener("message", onMessage);
            postForm.remove();
            responseFrame.remove();
        }

        function onMessage(event) {
            const result = event.data;
            if (!result || result.type !== "hire-me-submit-result" || result.submissionId !== submissionId) {
                return;
            }

            cleanup();
            if (result.status === "success" || result.status === "partial") {
                resolve(result);
            } else {
                reject(new Error(result.message || "Apps Script could not save the hiring request."));
            }
        }

        window.addEventListener("message", onMessage);
        postForm.submit();
    });
}

function applyDialCode() {
    const dialCode = countryDialCodes[countrySelect.value] || "+--";
    phonePrefix.textContent = dialCode;
    phoneInput.disabled = dialCode === "+--";
    phoneInput.placeholder = dialCode === "+--" ? "Select country first" : "Enter local number";
}

function sanitizePhoneInput() {
    phoneInput.value = phoneInput.value.replace(/\D/g, "");
}

function formIsComplete() {
    return requiredFields.every((field) => field.value.trim() && field.checkValidity());
}

function updateProgress() {
    const completed = requiredFields.filter((field) => field.value.trim() && field.checkValidity()).length;
    const percent = Math.round((completed / requiredFields.length) * 100);
    progressBar.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;
    submitButton.disabled = !formIsComplete();
    submitHint.textContent = submitButton.disabled
        ? "Please complete all required fields"
        : "Ready to send your hiring request";
    submitHint.style.color = "";
}

function updateOfferSummary() {
    offerRole.textContent = roleSelect.value || "your chosen position";
    offerSalary.textContent = salaryInput.value.trim() || "compensation to be discussed";
}

form.addEventListener("input", (event) => {
    if (event.target === phoneInput) sanitizePhoneInput();
    if (event.target === roleSelect || event.target === salaryInput) updateOfferSummary();
    updateProgress();
});

form.addEventListener("change", (event) => {
    if (event.target === countrySelect) {
        applyDialCode();
        if (!countryDialCodes[countrySelect.value]) phoneInput.value = "";
    }
    if (event.target === roleSelect || event.target === salaryInput) updateOfferSummary();
    updateProgress();
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!formIsComplete()) {
        form.reportValidity();
        updateProgress();
        return;
    }

    submitButton.disabled = true;
    submitButton.querySelector("span:first-child").textContent = "Submitting...";
    submitHint.textContent = "Sending your hiring request securely...";

    const dialCode = countryDialCodes[countrySelect.value] || "";
    const payload = new URLSearchParams();
    payload.set("Role", document.getElementById("role").value);
    payload.set("Salary", document.getElementById("salary").value.trim());
    payload.set("Name", document.getElementById("name").value.trim());
    payload.set("Company_Name", document.getElementById("company").value.trim());
    payload.set("Country", countrySelect.value);
    payload.set("State", document.getElementById("state").value.trim());
    payload.set("Number", `${dialCode} ${phoneInput.value.trim()}`.trim());
    payload.set("Email", document.getElementById("email").value.trim());

    try {
        await postHireRequestAndWaitForConfirmation(payload);
        successRole.textContent = document.getElementById("role").value;
        successSalary.textContent = document.getElementById("salary").value.trim() || "Not specified";
        form.hidden = true;
        document.querySelector(".card-header").hidden = true;
        document.querySelector(".progress-wrap").hidden = true;
        successCard.hidden = false;
        successCard.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
        console.error("Hiring request submission failed:", error);
        submitButton.disabled = false;
        submitButton.querySelector("span:first-child").textContent = "Send hiring request";
        submitHint.textContent = error instanceof Error
            ? error.message
            : "We couldn't submit your request right now. Please try again later.";
        submitHint.style.color = "#d95454";
    }
});

newRequestButton.addEventListener("click", () => {
    form.reset();
    successCard.hidden = true;
    form.hidden = false;
    document.querySelector(".card-header").hidden = false;
    document.querySelector(".progress-wrap").hidden = false;
    submitButton.querySelector("span:first-child").textContent = "Send hiring request";
    applyDialCode();
    updateOfferSummary();
    updateProgress();
    document.getElementById("role").focus();
});

applyDialCode();
updateOfferSummary();
updateProgress();
