"use strict";

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxBl2Tc1Bvum6kRuSmJwgBLUW-frZ7ynrW-IQtHB8pkdmbpH5a6JQNetJFBmuJlvsz7/exec";

const form = document.getElementById("inquiryForm");
const submitButton = document.getElementById("submitButton");
const submitHint = document.getElementById("submitHint");
const progressBar = document.getElementById("progressBar");
const progressPercent = document.getElementById("progressPercent");
const whatsappGroup = document.getElementById("whatsappGroup");
const whatsappInput = document.getElementById("whatsapp");
const successCard = document.getElementById("successCard");
const newInquiryButton = document.getElementById("newInquiry");
const countrySelect = document.getElementById("country");
const phoneInput = document.getElementById("phone");
const phonePrefix = document.getElementById("phonePrefix");
const whatsappPrefix = document.getElementById("whatsappPrefix");
const countryDialCodes = {
    "India": "+91",
    "Russia": "+7",
    "United Kingdom": "+44",
    "United States": "+1",
    "Dubai": "+971"
};

const requiredIds = ["name", "country", "stateCity", "phone", "email", "subject", "message"];

function postInquiryAndWaitForConfirmation(payload) {
    const submissionId = window.crypto && typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    payload.set("submissionId", submissionId);

    const frameName = `inquiry-response-${submissionId}`;
    const responseFrame = document.createElement("iframe");
    responseFrame.name = frameName;
    responseFrame.title = "Inquiry submission response";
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
            reject(new Error("No confirmation received. The inquiry may still have been saved; check the sheet and Apps Script Executions before retrying."));
        }, 20000);

        function cleanup() {
            clearTimeout(timeoutId);
            window.removeEventListener("message", onMessage);
            postForm.remove();
            responseFrame.remove();
        }

        function onMessage(event) {
            const result = event.data;
            // Apps Script may send the acknowledgement from a nested sandbox frame.
            if (!result || result.type !== "inquiry-submit-result" || result.submissionId !== submissionId) {
                return;
            }

            cleanup();
            if (result.status === "success" || result.status === "partial") {
                resolve(result);
            } else {
                reject(new Error(result.message || "Apps Script could not save the inquiry."));
            }
        }

        window.addEventListener("message", onMessage);
        postForm.submit();
    });
}

function selectedWhatsAppChoice() {
    return form.querySelector('input[name="WhatsApp_Same"]:checked');
}

function validateEmail(value) {
    if (!value) return "Email address is required.";

    const emailPattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailPattern.test(value)) return "Please enter a valid email address.";
    if (value.includes("..")) return "Please enter a valid email address.";
    return "";
}

function validatePhone(value) {
    if (!value) return "Phone number is required.";

    const digits = value.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
        return "Phone number must contain 8 to 15 digits.";
    }
    if (/^(\d)\1+$/.test(digits)) return "Please enter a valid phone number.";
    return "";
}

function applyDialCode() {
    const code = countryDialCodes[countrySelect.value] || "+--";
    phonePrefix.textContent = code;
    whatsappPrefix.textContent = code;
    phoneInput.disabled = code === "+--";
    whatsappInput.disabled = code === "+--";
    phoneInput.placeholder = code === "+--" ? "Select country first" : "Enter local number";
    whatsappInput.placeholder = code === "+--" ? "Select country first" : "Enter local number";
}

function sanitizePhoneInput(input) {
    const digits = input.value.replace(/\D/g, "");
    input.value = digits;
}

function validateField(field, force = false) {
    if (!field) return "";

    const value = field.value.trim();
    let message = "";

    if (field.id === "email") {
        message = validateEmail(value);
    } else if (field.id === "phone" || field.id === "whatsapp") {
        message = validatePhone(value);
    } else if (field.required && !value) {
        message = "This field is required.";
    } else if (field.id === "name" && value && value.length < 2) {
        message = "Please enter at least 2 characters.";
    } else if (field.id === "stateCity" && value && value.length < 2) {
        message = "Please enter your state and city.";
    } else if (field.id === "message" && value && value.length < 10) {
        message = "Please write at least 10 characters.";
    }

    if (value && !message && (field.id === "email" || field.id === "phone" || field.id === "whatsapp")) {
        message = "";
    }

    const group = field.closest(".field-group");
    if (group) {
        const status = group.querySelector(".field-status");
        const shouldShow = force || value.length > 0;

        group.classList.remove("valid", "invalid");
        if (shouldShow && message) {
            group.classList.add("invalid");
            if (status) status.textContent = message;
        } else if (shouldShow && !message) {
            group.classList.add("valid");
            if (status) {
                if (field.id === "email") status.textContent = "✓ Valid email address";
                else if (field.id === "phone" || field.id === "whatsapp") status.textContent = "✓ Valid phone number";
                else status.textContent = "✓ Looks good";
            }
        } else if (status) {
            status.textContent = "";
        }
    }

    return message;
}

function basicFieldsValid() {
    return requiredIds.every((id) => {
        const field = document.getElementById(id);
        return field.value.trim() !== "" && !validateField(field, false);
    });
}

function isFormComplete() {
    const choice = selectedWhatsAppChoice();
    if (!choice || !basicFieldsValid()) return false;

    if (choice.value === "No") {
        return whatsappInput.value.trim() !== "" && !validateField(whatsappInput, false);
    }
    return true;
}

function updateProgress() {
    const choice = selectedWhatsAppChoice();
    let completed = requiredIds.filter((id) => {
        const field = document.getElementById(id);
        return field.value.trim() !== "" && !validateField(field, false);
    }).length;

    if (choice) completed++;
    if (choice && choice.value === "No" && whatsappInput.value.trim() && !validateField(whatsappInput, false)) {
        completed++;
    }

    const total = choice && choice.value === "No" ? 9 : 8;
    const percent = Math.min(100, Math.round((completed / total) * 100));
    progressBar.style.width = percent + "%";
    progressPercent.textContent = percent + "%";

    const complete = isFormComplete();
    submitButton.disabled = !complete;
    submitHint.textContent = complete
        ? "Ready to submit your inquiry"
        : "Please complete all required fields";
    submitHint.style.color = "";
}

form.addEventListener("input", (event) => {
    if (event.target.matches("input, textarea, select")) {
        if (event.target.id === "phone" || event.target.id === "whatsapp") {
            sanitizePhoneInput(event.target);
        }
        validateField(event.target);
        applyDialCode();
        updateProgress();
    }
});

form.addEventListener("change", (event) => {
    if (event.target === countrySelect) {
        applyDialCode();
        if (!countryDialCodes[countrySelect.value]) {
            phoneInput.value = "";
            whatsappInput.value = "";
        }
    }
    if (event.target.matches("select")) validateField(event.target);

    if (event.target.name === "WhatsApp_Same") {
        const showAlternate = event.target.value === "No";
        whatsappGroup.hidden = !showAlternate;
        whatsappInput.required = showAlternate;
        document.querySelectorAll(".choice-card").forEach((card) => {
            card.classList.remove("selected", "yes-selected", "no-selected");
        });
        event.target.closest(".choice-card").classList.add("selected");
        event.target.closest(".choice-card").classList.toggle("yes-selected", event.target.value === "Yes");
        event.target.closest(".choice-card").classList.toggle("no-selected", event.target.value === "No");

        if (!showAlternate) {
            whatsappInput.value = "";
            const group = whatsappGroup.querySelector(".field-group");
            if (group) group.classList.remove("valid", "invalid");
            const status = whatsappGroup.querySelector(".field-status");
            if (status) status.textContent = "";
        }
    }
    applyDialCode();
    updateProgress();
});

submitButton.addEventListener("pointerenter", () => {
    if (submitButton.disabled) {
        submitHint.textContent = "Complete the remaining fields to submit";
        submitHint.style.color = "#d95454";
    }
});

submitButton.addEventListener("pointerleave", () => {
    if (submitButton.disabled) {
        submitHint.textContent = "Please complete all required fields";
        submitHint.style.color = "";
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isFormComplete()) {
        requiredIds.forEach((id) => validateField(document.getElementById(id), true));

        const choice = selectedWhatsAppChoice();
        if (!choice) {
            submitHint.textContent = "Please answer the WhatsApp number question";
            submitHint.style.color = "#d95454";
        } else if (choice.value === "No") {
            validateField(whatsappInput, true);
        }
        return;
    }

    submitButton.disabled = true;
    submitButton.querySelector("span:first-child").textContent = "Submitting...";
    submitHint.textContent = "Sending your inquiry securely...";

    const choice = selectedWhatsAppChoice();
    const phoneCode = countryDialCodes[countrySelect.value] || "";
    const payload = new URLSearchParams();
    payload.set("Name", document.getElementById("name").value.trim());
    payload.set("Country", document.getElementById("country").value);
    payload.set("State-City", document.getElementById("stateCity").value.trim());
    payload.set("Number", `${phoneCode} ${phoneInput.value.trim()}`.trim());
    payload.set("WhatsApp_Number", choice.value === "Yes"
        ? `${phoneCode} ${phoneInput.value.trim()}`.trim()
        : `${phoneCode} ${whatsappInput.value.trim()}`.trim());
    payload.set("Email", document.getElementById("email").value.trim());
    payload.set("Inquiry_Subject", document.getElementById("subject").value);
    payload.set("Message", document.getElementById("message").value.trim());

    try {
        if (GOOGLE_SCRIPT_URL.includes("PASTE_YOUR")) {
            throw new Error("Google Sheets connection is not configured.");
        }

        await postInquiryAndWaitForConfirmation(payload);

        form.hidden = true;
        document.querySelector(".card-header").hidden = true;
        document.querySelector(".progress-wrap").hidden = true;
        successCard.hidden = false;
        successCard.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
        console.error("Inquiry submission failed:", error);
        submitButton.disabled = false;
        submitButton.querySelector("span:first-child").textContent = "Submit inquiry";
        submitHint.textContent = "We couldn't submit your inquiry right now. Please try again later.";
        submitHint.style.color = "#d95454";
    }
});

newInquiryButton.addEventListener("click", () => {
    form.reset();
    whatsappGroup.hidden = true;
    whatsappInput.required = false;
    successCard.hidden = true;
    form.hidden = false;
    document.querySelector(".card-header").hidden = false;
    document.querySelector(".progress-wrap").hidden = false;

    document.querySelectorAll(".field-group").forEach((group) => {
        group.classList.remove("valid", "invalid");
        const status = group.querySelector(".field-status");
        if (status) status.textContent = "";
    });
    document.querySelectorAll(".choice-card").forEach((card) => {
        card.classList.remove("selected", "yes-selected", "no-selected");
    });

    submitButton.querySelector("span:first-child").textContent = "Submit inquiry";
    submitHint.style.color = "";
    applyDialCode();
    updateProgress();
    document.getElementById("name").focus();
});

applyDialCode();
updateProgress();
