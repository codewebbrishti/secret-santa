
import "./aws-config.js";
import {
    fetchAuthSession,
    getCurrentUser,
    fetchUserAttributes
} from "aws-amplify/auth";

const API_BASE_URL =
    "https://9kvh7ftod4.execute-api.ap-southeast-2.amazonaws.com";

// ==========================================
// API
// ==========================================

async function apiRequest(endpoint, method = "GET", body = null) {
    const session = await fetchAuthSession();
    const token = session.tokens?.accessToken?.toString();

    if (!token) {
        throw new Error("Your session has expired. Please log in again.");
    }

    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: token
        }
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

// ==========================================
// HELPERS
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]
    );
}

async function getUserDetails() {
    const user = await getCurrentUser();
    const attributes = await fetchUserAttributes();

    return {
        userId: user.userId,
        name: attributes.name || attributes.email || "Santa",
        email: attributes.email || ""
    };
}

// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
    const dashboard = document.getElementById("dashboard-page");

    if (!dashboard) return;

    const groupList = document.getElementById("groupList");
    const message = document.getElementById("auth-message");

    try {
        const user = await getUserDetails();

        const nameElement = document.getElementById("userName");

        if (nameElement) {
            nameElement.textContent = user.name;
        }

        if (groupList) {
            groupList.innerHTML = `
                <p class="loading-state">Loading your exchanges...</p>
            `;
        }

        const result = await apiRequest("/groups/mine");
        const groups = result.groups || [];

        // Dashboard displays only groups whose draw is not completed.
        // All groups remain available on the My Groups page.
        const activeGroups = groups.filter(
            group => String(group.status || "").toUpperCase() !== "DRAWN"
        );

        const totalElement = document.getElementById("totalGroups");
        const hostedElement = document.getElementById("hostedGroups");

        if (totalElement) {
            totalElement.textContent = activeGroups.length;
        }

        if (hostedElement) {
            hostedElement.textContent = activeGroups.filter(
                group => group.role === "ORGANIZER"
            ).length;
        }

        if (message) {
            message.textContent = activeGroups.length
                ? "Your Christmas exchanges are waiting. ✨"
                : "No active exchanges yet. Create your first one! 🎁";
        }

        if (!groupList) return;

        if (activeGroups.length === 0) {
            groupList.innerHTML = `
                <div class="empty-state">
                    <span class="empty-icon">🎄</span>
                    <p>No active exchanges yet.</p>
                    <span>Your completed exchanges are available in My Groups.</span>
                </div>
            `;
            return;
        }

        groupList.innerHTML = activeGroups.map(group => `
            <a
                class="group-item"
                href="group.html?id=${encodeURIComponent(group.groupId)}"
            >
                <span class="group-name">
                    ${escapeHTML(group.groupName)}
                </span>
                <span class="group-arrow">→</span>
            </a>
        `).join("");

    } catch (error) {
        console.error("Dashboard error:", error);

        if (
            error.name === "NotAuthorizedException" ||
            error.message.toLowerCase().includes("session")
        ) {
            window.location.replace("login.html");
            return;
        }

        if (groupList) {
            groupList.innerHTML = `
                <p class="error-message">
                    ${escapeHTML(error.message)}
                </p>
            `;
        }
    }
}

// ==========================================
// CREATE GROUP
// ==========================================

async function createGroup(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const message = document.getElementById("auth-message");

    const groupName =
        document.getElementById("groupName").value.trim();

    const budget =
        Number(document.getElementById("budget").value);

    const currency =
        document.getElementById("currency").value;

    const exchangeDate =
        document.getElementById("exchangeDate").value;

    if (!groupName || !budget || budget <= 0 || !exchangeDate) {
        if (message) {
            message.textContent = "Please complete all required fields.";
        }
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = "Creating your exchange...";
    }

    if (message) message.textContent = "";

    try {
        const result = await apiRequest(
            "/groups",
            "POST",
            {
                groupName,
                budget,
                currency,
                exchangeDate
            }
        );

        alert(
            result.message ||
            "Your Secret Santa exchange has been created! 🎄"
        );

        window.location.href = "dashboard.html";

    } catch (error) {
        console.error("Create group error:", error);

        if (message) {
            message.textContent = error.message;
        } else {
            alert(error.message);
        }

        if (button) {
            button.disabled = false;
            button.textContent = "Create Exchange";
        }
    }
}

// ==========================================
// JOIN GROUP API
// ==========================================

async function joinGroup(inviteCode) {
    return apiRequest(
        "/groups/join",
        "POST",
        { inviteCode }
    );
}

// ==========================================
// JOIN GROUP FORM
// ==========================================

async function handleJoinGroup(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const input = document.getElementById("inviteCode");
    const message = document.getElementById("joinGroupMessage");

    const inviteCode = input.value.trim();

    if (!inviteCode) {
        message.textContent = "Please enter an invitation code.";
        return;
    }

    button.disabled = true;
    button.textContent = "Joining exchange...";
    message.textContent = "";

    try {
        const result = await joinGroup(inviteCode);

        const groupId =
            result.group?.groupId || result.groupId;

        if (!groupId) {
            throw new Error(
                "You joined successfully, but the group ID was not returned."
            );
        }

        message.textContent =
            result.message || "You joined the exchange successfully! 🎄";

        window.location.href =
            `group.html?id=${encodeURIComponent(groupId)}`;

    } catch (error) {
        console.error("Join group error:", error);

        message.textContent = error.message;

        button.disabled = false;
        button.textContent = "Join Exchange";
    }
}

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    if (document.getElementById("dashboard-page")) {
        loadDashboard();
    }

    const createForm = document.getElementById("groupForm");

    if (createForm) {
        createForm.addEventListener("submit", createGroup);
    }

    const joinForm = document.getElementById("joinGroupForm");

    if (joinForm) {
        joinForm.addEventListener("submit", handleJoinGroup);
    }

    const dateInput = document.getElementById("exchangeDate");

    if (dateInput) {
        const today = new Date();

        const localToday = new Date(
            today.getTime() - today.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];

        dateInput.min = localToday;
    }
});

// ==========================================
// GLOBAL ACCESS FOR OTHER PAGE SCRIPTS
// ==========================================

window.SecretSantaAPI = {
    apiRequest,
    loadDashboard,
    createGroup,
    joinGroup,
    escapeHTML
};
