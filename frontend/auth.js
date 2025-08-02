// Authentication JavaScript

// API Configuration
const API_BASE_URL = 'http://localhost:5001/api'; // Backend server URL

document.addEventListener("DOMContentLoaded", () => {
    // Get URL parameters
    const urlParams = new URLSearchParams(window.location.search)
    const userType = urlParams.get("type") || "user"
    const mode = urlParams.get("mode") || "signin"

    // Initialize the page
    initializePage(userType, mode)

    // User type selection
    const userTypes = document.querySelectorAll(".user-type")
    userTypes.forEach((type) => {
        type.addEventListener("click", function () {
            const selectedType = this.getAttribute("data-type")
            selectUserType(selectedType)
        })
    })

    // Form switching
    const switchFormLinks = document.querySelectorAll(".switch-form")
    switchFormLinks.forEach((link) => {
        link.addEventListener("click", function (e) {
            e.preventDefault()
            switchForm()
        })
    })

    // Password toggle
    const passwordToggles = document.querySelectorAll(".password-toggle")
    passwordToggles.forEach((toggle) => {
        toggle.addEventListener("click", function () {
            const input = this.parentElement.querySelector("input")
            const icon = this.querySelector("i")

            if (input.type === "password") {
                input.type = "text"
                icon.classList.remove("fa-eye")
                icon.classList.add("fa-eye-slash")
            } else {
                input.type = "password"
                icon.classList.remove("fa-eye-slash")
                icon.classList.add("fa-eye")
            }
        })
    })

    // Form submissions
    const signinForm = document.getElementById("signinForm")
    const signupForm = document.getElementById("signupForm")
    const forgotPasswordForm = document.getElementById("forgotPasswordForm")
    const resetPasswordForm = document.getElementById("resetPasswordForm")

    if (signinForm) {
        signinForm.addEventListener("submit", handleSignIn)
    }

    if (signupForm) {
        signupForm.addEventListener("submit", handleSignUp)
    }

    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener("submit", handleForgotPassword)
    }

    if (resetPasswordForm) {
        resetPasswordForm.addEventListener("submit", handleResetPassword)
    }

    // Forgot password links
    const forgotPasswordLink = document.querySelector(".forgot-password")
    const backToSigninLink = document.querySelector(".back-to-signin")
    const resendResetCodeLink = document.querySelector(".resend-reset-code")

    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener("click", function (e) {
            e.preventDefault()
            showForgotPasswordForm()
        })
    }

    if (backToSigninLink) {
        backToSigninLink.addEventListener("click", function (e) {
            e.preventDefault()
            backToSignIn()
        })
    }

    if (resendResetCodeLink) {
        resendResetCodeLink.addEventListener("click", handleResendResetCode)
    }

    // Social sign in
    const socialButtons = document.querySelectorAll(".social-btn")
    socialButtons.forEach((btn) => {
        btn.addEventListener("click", function () {
            const provider = this.classList.contains("google-btn") ? "Google" : "Facebook"
            handleSocialSignIn(provider)
        })
    })

    // Role-specific field visibility
    const userTypeElements = document.querySelectorAll(".user-type")
    userTypeElements.forEach((element) => {
        element.addEventListener("click", function () {
            const type = this.getAttribute("data-type")
            showRoleSpecificFields(type)
        })
    })
})

// Initialize page based on URL parameters
function initializePage(userType, mode) {
    // Select user type
    selectUserType(userType)

    // Show appropriate form
    if (mode === "signup") {
        switchToSignUp()
    } else {
        switchToSignIn()
    }

    // Show role-specific fields
    showRoleSpecificFields(userType)
}

// Select user type
function selectUserType(type) {
    const userTypes = document.querySelectorAll(".user-type")
    userTypes.forEach((userType) => {
        userType.classList.remove("active")
        if (userType.getAttribute("data-type") === type) {
            userType.classList.add("active")
        }
    })

    // Update form text
    updateFormText(type)

    // Show role-specific fields
    showRoleSpecificFields(type)

    // Handle admin-specific behavior
    if (type === 'admin') {
        // Hide signup option for admin
        const switchFormLink = document.querySelector('.switch-form');
        const formFooter = document.querySelector('.signin-form .form-footer');
        if (switchFormLink && formFooter) {
            formFooter.style.display = 'none';
        }

        // Ensure signin form is shown
        switchToSignIn();

        // Show admin-specific message
        showNotification("Admin accounts cannot be created through registration", "info");
    } else {
        // Show signup option for non-admin users
        const formFooter = document.querySelector('.signin-form .form-footer');
        if (formFooter) {
            formFooter.style.display = 'block';
        }
    }

    // Update URL
    const url = new URL(window.location)
    url.searchParams.set("type", type)
    window.history.replaceState({}, "", url)
}

// Update form text based on user type
function updateFormText(type) {
    const typeTexts = {
        user: "User Account",
        rider: "Rider Account",
        renter: "Vehicle Owner Account",
        admin: "Admin Account",
    }

    const signInDescriptions = {
        user: "Sign in to book rides and rent vehicles",
        rider: "Sign in to provide eco-friendly rides",
        renter: "Sign in to manage your vehicle rentals",
        admin: "Administrative access to platform management"
    }

    const userTypeText = document.getElementById("userTypeText")
    const userTypeTextSignup = document.getElementById("userTypeTextSignup")
    const formHeader = document.querySelector(".signin-form .form-header p")

    if (userTypeText) {
        userTypeText.textContent = typeTexts[type] || "account"
    }
    if (userTypeTextSignup) {
        userTypeTextSignup.textContent = typeTexts[type] || "account"
    }
    if (formHeader) {
        formHeader.innerHTML = signInDescriptions[type] || "Sign in to your account"
    }
}

// Show role-specific fields
function showRoleSpecificFields(type) {
    const riderFields = document.querySelector(".rider-fields")
    const renterFields = document.querySelector(".renter-fields")

    // Hide all role-specific fields
    if (riderFields) riderFields.style.display = "none"
    if (renterFields) renterFields.style.display = "none"

    // Show relevant fields
    if (type === "rider" && riderFields) {
        riderFields.style.display = "block"
    } else if (type === "renter" && renterFields) {
        renterFields.style.display = "block"
    }
}

// Switch between forms
function switchForm() {
    const selectedUserType = document.querySelector(".user-type.active")?.getAttribute("data-type") || "user";

    // Prevent admin from accessing signup
    if (selectedUserType === 'admin') {
        showNotification("Admin accounts cannot be created through registration", "warning");
        return;
    }

    const signinForm = document.querySelector(".signin-form")
    const signupForm = document.querySelector(".signup-form")

    if (signinForm.style.display === "none") {
        switchToSignIn()
    } else {
        switchToSignUp()
    }
}

// Switch to sign in form
function switchToSignIn() {
    const signinForm = document.querySelector(".signin-form")
    const signupForm = document.querySelector(".signup-form")

    signinForm.style.display = "block"
    signupForm.style.display = "none"

    // Update URL
    const url = new URL(window.location)
    url.searchParams.set("mode", "signin")
    window.history.replaceState({}, "", url)
}

// Switch to sign up form
function switchToSignUp() {
    const signinForm = document.querySelector(".signin-form")
    const signupForm = document.querySelector(".signup-form")

    signinForm.style.display = "none"
    signupForm.style.display = "block"

    // Update URL
    const url = new URL(window.location)
    url.searchParams.set("mode", "signup")
    window.history.replaceState({}, "", url)
}

// Handle sign in
function handleSignIn(e) {
    e.preventDefault()

    const email = document.getElementById("signinEmail").value
    const password = document.getElementById("signinPassword").value
    const selectedUserType = document.querySelector(".user-type.active")?.getAttribute("data-type") || "user"

    // Basic validation
    if (!email || !password) {
        showNotification("Please fill in all fields", "error")
        return
    }

    // Show loading
    showLoading("Signing you in...")

    // Prepare signin data
    const signinData = {
        email: email,
        password: password,
        userType: selectedUserType
    };

    // Determine the appropriate endpoint
    const endpoint = selectedUserType === 'admin' ? 'admin-login' : 'login';

    // Make API call to login user
    fetch(`${API_BASE_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(signinData)
    })
        .then(response => response.json())
        .then(data => {
            hideLoading();

            if (data.success) {
                // Store token and user info
                localStorage.setItem('token', data.token);
                localStorage.setItem('ecoride_user', JSON.stringify(data.user));

                showNotification("Sign in successful!", "success");

                // Redirect to appropriate dashboard
                setTimeout(() => {
                    redirectToDashboard(selectedUserType);
                }, 1500);
            } else {
                showNotification(data.message || "Login failed. Please check your credentials.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Login error:', error);
            showNotification("Network error. Please check your connection and try again.", "error");
        });
}

// Handle sign up
function handleSignUp(e) {
    e.preventDefault()

    const selectedUserType = document.querySelector(".user-type.active")?.getAttribute("data-type") || "user"

    // Prevent admin registration
    if (selectedUserType === 'admin') {
        showNotification("Admin accounts cannot be created through registration", "error");
        return;
    }

    const firstName = document.getElementById("firstName").value
    const lastName = document.getElementById("lastName").value
    const email = document.getElementById("signupEmail").value
    const phone = document.getElementById("phoneNumber").value
    const password = document.getElementById("signupPassword").value
    const confirmPassword = document.getElementById("confirmPassword").value
    const agreeTerms = document.getElementById("agreeTerms").checked

    // Validation
    if (!firstName || !lastName || !email || !phone || !password || !confirmPassword) {
        showNotification("Please fill in all required fields", "error")
        return
    }

    if (password !== confirmPassword) {
        showNotification("Passwords do not match", "error")
        return
    }

    if (password.length < 6) {
        showNotification("Password must be at least 6 characters", "error")
        return
    }

    if (!agreeTerms) {
        showNotification("Please agree to the Terms of Service", "error")
        return
    }

    // Role-specific validation
    if (selectedUserType === "rider") {
        const licenseNumber = document.getElementById("licenseNumber").value
        const vehicleType = document.getElementById("vehicleType").value

        if (!licenseNumber || !vehicleType) {
            showNotification("Please fill in all rider-specific fields", "error")
            return
        }
    }

    if (selectedUserType === "renter") {
        const vehicleCount = document.getElementById("vehicleCount").value

        if (!vehicleCount) {
            showNotification("Please specify the number of vehicles", "error")
            return
        }
    }

    // Show loading
    showLoading("Creating your account...")

    // Prepare signup data
    const signupData = {
        firstName: firstName,
        lastName: lastName,
        email: email,
        phone: phone,
        password: password,
        userType: selectedUserType
    };

    // Add role-specific fields
    if (selectedUserType === "rider") {
        const licenseNumber = document.getElementById("licenseNumber")?.value;
        const vehicleType = document.getElementById("vehicleType")?.value;
        const experience = document.getElementById("experience")?.value;

        if (licenseNumber) signupData.licenseNumber = licenseNumber;
        if (vehicleType) signupData.vehicleType = vehicleType;
        if (experience) signupData.experience = experience;
    }

    if (selectedUserType === "renter") {
        const businessName = document.getElementById("businessName")?.value;
        const vehicleCount = document.getElementById("vehicleCount")?.value;

        if (businessName) signupData.businessName = businessName;
        if (vehicleCount) signupData.vehicleCount = parseInt(vehicleCount);
    }

    // Make API call to register user
    fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(signupData)
    })
        .then(response => response.json())
        .then(data => {
            hideLoading();

            if (data.success) {
                // DON'T store token yet - user needs to verify email first
                // Store user email temporarily for OTP verification
                sessionStorage.setItem('pendingUser', JSON.stringify({
                    email: email,
                    userType: selectedUserType
                }));

                showNotification("Account created successfully! Please check your email for OTP verification.", "success");

                // Show OTP verification form
                setTimeout(() => {
                    showOTPVerification();
                }, 1500);
            } else {
                showNotification(data.message || "Registration failed. Please try again.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Registration error:', error);
            showNotification("Network error. Please check your connection and try again.", "error");
        });
}

// Handle social sign in
function handleSocialSignIn(provider) {
    showLoading(`Connecting with ${provider}...`)

    setTimeout(() => {
        hideLoading()
        showNotification(`${provider} sign in successful!`, "success")

        const selectedUserType = document.querySelector(".user-type.active")?.getAttribute("data-type") || "user"

        // Store user info
        const userInfo = {
            email: `user@${provider.toLowerCase()}.com`,
            name: `${provider} User`,
            type: selectedUserType,
            provider: provider,
            loginTime: new Date().toISOString(),
        }
        localStorage.setItem("ecoride_user", JSON.stringify(userInfo))

        setTimeout(() => {
            redirectToDashboard(selectedUserType)
        }, 1500)
    }, 2000)
}

// Redirect to appropriate dashboard
function redirectToDashboard(userType) {
    const dashboardUrls = {
        user: "user.html",
        rider: "rider.html",
        renter: "renting.html",
        admin: "admin.html",
    }

    const url = dashboardUrls[userType] || "user.html"
    window.location.href = url
}

// Show loading overlay
function showLoading(message = "Loading...") {
    const overlay = document.querySelector(".loading-overlay")
    const loadingText = overlay.querySelector("p")

    loadingText.textContent = message
    overlay.style.display = "flex"
}

// Hide loading overlay
function hideLoading() {
    const overlay = document.querySelector(".loading-overlay")
    overlay.style.display = "none"
}

// Notification system
function showNotification(message, type = "info") {
    const notification = document.createElement("div")
    notification.className = `notification notification-${type}`
    notification.textContent = message

    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 300px;
    `

    switch (type) {
        case "success":
            notification.style.backgroundColor = "#28a745"
            break
        case "error":
            notification.style.backgroundColor = "#dc3545"
            break
        case "warning":
            notification.style.backgroundColor = "#ffc107"
            notification.style.color = "#000"
            break
        case "info":
            notification.style.backgroundColor = "#17a2b8"
            break
        default:
            notification.style.backgroundColor = "#6c757d"
    }

    document.body.appendChild(notification)

    setTimeout(() => {
        notification.style.transform = "translateX(0)"
    }, 100)

    setTimeout(() => {
        notification.style.transform = "translateX(100%)"
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification)
            }
        }, 300)
    }, 4000)
}

// Form validation helpers
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
}

function validatePhone(phone) {
    const phoneRegex = /^[6-9]\d{9}$/
    return phoneRegex.test(phone)
}

// Password strength checker
function checkPasswordStrength(password) {
    let strength = 0
    const checks = {
        length: password.length >= 8,
        lowercase: /[a-z]/.test(password),
        uppercase: /[A-Z]/.test(password),
        numbers: /\d/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    }

    Object.values(checks).forEach((check) => {
        if (check) strength++
    })

    return {
        score: strength,
        checks: checks,
    }
}

// Real-time password validation
document.addEventListener("DOMContentLoaded", () => {
    const passwordInput = document.getElementById("signupPassword")
    if (passwordInput) {
        passwordInput.addEventListener("input", function () {
            const strength = checkPasswordStrength(this.value)
            // You can add visual feedback here
        })
    }
})

// OTP Verification Functions
function showOTPVerification() {
    const pendingUser = JSON.parse(sessionStorage.getItem('pendingUser') || '{}');

    // Hide existing forms
    document.getElementById('signinForm').style.display = 'none';
    document.getElementById('signupForm').style.display = 'none';

    // Create OTP verification form
    const otpContainer = document.createElement('div');
    otpContainer.id = 'otpContainer';
    otpContainer.className = 'form-container';
    otpContainer.innerHTML = `
        <div class="form-header">
            <h2>Email Verification</h2>
            <p>We've sent a 6-digit OTP to <strong>${pendingUser.email}</strong></p>
        </div>
        <form id="otpForm">
            <div class="form-group">
                <label for="otpCode">Enter OTP Code</label>
                <input type="text" id="otpCode" maxlength="6" placeholder="Enter 6-digit OTP" required>
            </div>
            <button type="submit" class="auth-btn">Verify OTP</button>
            <div class="resend-otp">
                <p>Didn't receive the code? <a href="#" id="resendOTP">Resend OTP</a></p>
            </div>
        </form>
    `;

    // Insert the OTP form
    const authContainer = document.querySelector('.auth-container');
    authContainer.appendChild(otpContainer);

    // Add event listeners
    document.getElementById('otpForm').addEventListener('submit', handleOTPVerification);
    document.getElementById('resendOTP').addEventListener('click', handleResendOTP);

    // Auto-focus on OTP input
    document.getElementById('otpCode').focus();
}

function handleOTPVerification(e) {
    e.preventDefault();

    const otpCode = document.getElementById('otpCode').value;
    const pendingUser = JSON.parse(sessionStorage.getItem('pendingUser') || '{}');

    if (!otpCode || otpCode.length !== 6) {
        showNotification("Please enter a valid 6-digit OTP", "error");
        return;
    }

    showLoading("Verifying OTP...");

    // Make API call to verify OTP
    fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: pendingUser.email,
            otp: otpCode
        })
    })
        .then(response => {
            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error('Too many attempts. Please wait a few minutes before trying again.');
                } else if (response.status >= 500) {
                    throw new Error('Server error. Please try again later.');
                }
            }
            return response.json();
        })
        .then(data => {
            hideLoading();

            if (data.success) {
                showNotification("Email verified successfully!", "success");

                // Clear pending user data
                sessionStorage.removeItem('pendingUser');

                // Show success message and redirect to signin
                setTimeout(() => {
                    showNotification("Please sign in with your credentials", "info");
                    setTimeout(() => {
                        window.location.href = "auth.html?mode=signin";
                    }, 1500);
                }, 1500);
            } else {
                showNotification(data.message || "Invalid OTP. Please try again.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('OTP verification error:', error);
            showNotification("Network error. Please check your connection and try again.", "error");
        });
}

function handleResendOTP(e) {
    e.preventDefault();

    const pendingUser = JSON.parse(sessionStorage.getItem('pendingUser') || '{}');

    showLoading("Resending OTP...");

    // Make API call to resend OTP
    fetch(`${API_BASE_URL}/auth/send-otp`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: pendingUser.email
        })
    })
        .then(response => response.json())
        .then(data => {
            hideLoading();

            if (data.success) {
                showNotification("OTP sent successfully! Please check your email.", "success");
            } else {
                showNotification(data.message || "Failed to resend OTP. Please try again.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Resend OTP error:', error);
            showNotification("Network error. Please check your connection and try again.", "error");
        });
}

// Forgot Password Functions
function showForgotPasswordForm() {
    // Hide all forms
    document.getElementById('signinForm').parentElement.style.display = 'none';
    document.getElementById('signupForm').parentElement.style.display = 'none';
    document.querySelector('.forgot-password-form').style.display = 'block';
    document.querySelector('.reset-password-form').style.display = 'none';
}

function showResetPasswordForm() {
    document.querySelector('.forgot-password-form').style.display = 'none';
    document.querySelector('.reset-password-form').style.display = 'block';
}

function backToSignIn() {
    // Hide all forms
    document.querySelector('.forgot-password-form').style.display = 'none';
    document.querySelector('.reset-password-form').style.display = 'none';
    document.getElementById('signupForm').parentElement.style.display = 'none';

    // Show sign in form
    document.getElementById('signinForm').parentElement.style.display = 'block';
}

function handleForgotPassword(e) {
    e.preventDefault();

    const email = document.getElementById('resetEmail').value;

    if (!email) {
        showNotification("Please enter your email address", "error");
        return;
    }

    showLoading("Sending reset code...");

    // Make API call to request password reset
    fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: email })
    })
        .then(response => {
            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error('Too many attempts. Please wait before trying again.');
                }
            }
            return response.json();
        })
        .then(data => {
            hideLoading();

            if (data.success) {
                showNotification("Reset code sent successfully! Please check your email.", "success");

                // Store email temporarily for reset process
                sessionStorage.setItem('resetEmail', email);

                // Show reset password form
                setTimeout(() => {
                    showResetPasswordForm();
                }, 1500);
            } else {
                showNotification(data.message || "Failed to send reset code. Please try again.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Forgot password error:', error);
            showNotification(error.message || "Network error. Please check your connection and try again.", "error");
        });
}

function handleResetPassword(e) {
    e.preventDefault();

    const resetCode = document.getElementById('resetCode').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;
    const email = sessionStorage.getItem('resetEmail');

    if (!resetCode || resetCode.length !== 6) {
        showNotification("Please enter a valid 6-digit reset code", "error");
        return;
    }

    if (!newPassword || newPassword.length < 6) {
        showNotification("Password must be at least 6 characters long", "error");
        return;
    }

    if (newPassword !== confirmPassword) {
        showNotification("Passwords do not match", "error");
        return;
    }

    showLoading("Resetting password...");

    // Make API call to reset password
    fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email,
            resetToken: resetCode,
            newPassword: newPassword
        })
    })
        .then(response => {
            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error('Too many attempts. Please wait before trying again.');
                }
            }
            return response.json();
        })
        .then(data => {
            hideLoading();

            if (data.success) {
                showNotification("Password reset successfully!", "success");

                // Clear stored email
                sessionStorage.removeItem('resetEmail');

                // Redirect to sign in after success
                setTimeout(() => {
                    showNotification("Please sign in with your new password", "info");
                    setTimeout(() => {
                        backToSignIn();
                    }, 1500);
                }, 1500);
            } else {
                showNotification(data.message || "Failed to reset password. Please try again.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Reset password error:', error);
            showNotification(error.message || "Network error. Please check your connection and try again.", "error");
        });
}

function handleResendResetCode(e) {
    e.preventDefault();

    const email = sessionStorage.getItem('resetEmail');

    if (!email) {
        showNotification("Session expired. Please start the reset process again.", "error");
        backToSignIn();
        return;
    }

    showLoading("Resending reset code...");

    // Make API call to resend reset code
    fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: email })
    })
        .then(response => response.json())
        .then(data => {
            hideLoading();

            if (data.success) {
                showNotification("Reset code sent successfully! Please check your email.", "success");
            } else {
                showNotification(data.message || "Failed to resend reset code. Please try again.", "error");
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Resend reset code error:', error);
            showNotification("Network error. Please check your connection and try again.", "error");
        });
}
