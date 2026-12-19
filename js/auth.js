
import "./aws-config.js";

import {
    signUp,
    confirmSignUp,
    signIn,
    signOut,
    getCurrentUser,
    fetchAuthSession
} from "aws-amplify/auth";

// ==========================================
// DISPLAY MESSAGES
// ==========================================

function showMessage(message, isError = false) {
    const messageBox = document.getElementById("auth-message");

    if (!messageBox) {
        alert(message);
        return;
    }

    messageBox.textContent = message;
    messageBox.style.color = isError ? "#c0392b" : "#26734d";
}

// ==========================================
// CHECK EXISTING SESSION ON LOGIN PAGE
// ==========================================

const loginForm = document.getElementById("login-form");

if (loginForm) {
    try {
        await getCurrentUser();

        console.log("Existing session detected. Redirecting to dashboard.");

        window.location.replace("dashboard.html");

    } catch (error) {
        console.log("No active session. Login is available.");
    }
}

// ==========================================
// LOGOUT
// ==========================================

const logoutButton = document.getElementById("logout-button");

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Signing out...";

        try {
            await signOut();

            window.location.replace("login.html");

        } catch (error) {
            console.error("Logout error:", error);

            logoutButton.disabled = false;
            logoutButton.textContent = "Sign out ↗";

            alert("Logout failed: " + error.message);
        }
    });
}

// ==========================================
// REGISTER
// ==========================================

const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            const result = await signUp({
                username: email,
                password,
                options: {
                    userAttributes: {
                        email,
                        name
                    }
                }
            });

            if (result.nextStep.signUpStep === "CONFIRM_SIGN_UP") {
                document.getElementById("verification-section").hidden = false;

                showMessage(
                    "Registration successful! Check your email for the verification code."
                );

            } else {
                showMessage("Registration completed. You can now log in.");
            }

        } catch (error) {
            console.error("Registration error:", error);

            showMessage(error.message || "Registration failed.", true);
        }
    });
}

// ==========================================
// VERIFY EMAIL
// ==========================================

const verifyButton = document.getElementById("verify-button");

if (verifyButton) {
    verifyButton.addEventListener("click", async () => {
        const email = document.getElementById("email").value.trim();
        const code = document.getElementById("verification-code").value.trim();

        try {
            await confirmSignUp({
                username: email,
                confirmationCode: code
            });

            showMessage("Email verified! You can now log in.");

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            console.error("Verification error:", error);

            showMessage(error.message || "Verification failed.", true);
        }
    });
}

// ==========================================
// LOGIN
// ==========================================

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            const result = await signIn({
                username: email,
                password
            });

            if (result.isSignedIn) {
                showMessage("Login successful!");

                setTimeout(() => {
                    window.location.replace("dashboard.html");
                }, 700);

            } else {
                showMessage(
                    "Additional sign-in step required: " +
                    result.nextStep.signInStep,
                    true
                );
            }

        } catch (error) {
            console.error("Login error:", error);

            // Handle an already authenticated user gracefully.
            try {
                await getCurrentUser();

                window.location.replace("dashboard.html");

            } catch {
                showMessage(error.message || "Login failed.", true);
            }
        }
    });
}

// ==========================================
// PROTECT ALL PRIVATE PAGES
// ==========================================

const protectedPage = document.querySelector(
    "#dashboard-page, #groupForm, #my-groups-page"
);

if (protectedPage) {
    try {
        const user = await getCurrentUser();

        console.log("Authentication verified:", user);

    } catch (error) {
        console.error("Authentication required:", error);

        window.location.replace("login.html");
    }
}

// ==========================================
// EXPOSE ACCESS TOKEN
// ==========================================

window.getApiAccessToken = async function () {
    const session = await fetchAuthSession();

    return session.tokens?.accessToken?.toString();
};
