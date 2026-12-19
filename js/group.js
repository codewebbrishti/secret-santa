
import "./aws-config.js";

import {
    fetchAuthSession,
    getCurrentUser
} from "aws-amplify/auth";

// ==========================================
// CONFIGURATION
// ==========================================

const API_BASE_URL =
    "https://9kvh7ftod4.execute-api.ap-southeast-2.amazonaws.com";

const params = new URLSearchParams(window.location.search);
const groupId = params.get("id");

let currentGroup = null;
let currentRole = null;

let participantCount = 0;
let wishlistCompleted = 0;
let wishlistPending = 0;
let completionPercentage = 0;
let allWishlistsCompleted = false;

// ==========================================
// API REQUEST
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
            Authorization: `Bearer ${token}`
        }
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        options
    );

    let data;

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
// SAFE HTML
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

// ==========================================
// DISPLAY MESSAGES
// ==========================================

function showError(message) {

    const element = document.getElementById("workspaceError");

    element.textContent = message;
    element.hidden = false;
}

function clearError() {

    const element = document.getElementById("workspaceError");

    element.textContent = "";
    element.hidden = true;
}

// ==========================================
// LOAD GROUP DETAILS
// ==========================================

async function loadWorkspace() {

    if (!groupId) {
        showError("No group ID was found. Please return to your dashboard.");
        return;
    }

    try {

        await getCurrentUser();

        const result = await apiRequest("/groups/mine");
        const groups = result.groups || [];

        currentGroup = groups.find(
            group => group.groupId === groupId
        );

        if (!currentGroup) {
            throw new Error(
                "This exchange could not be found in your groups."
            );
        }

        currentRole = currentGroup.role;

        document.getElementById("groupName").textContent =
            currentGroup.groupName;

        document.getElementById("groupBudget").textContent =
            `${currentGroup.currency || "INR"} ${currentGroup.budget}`;

        document.getElementById("groupDate").textContent =
            formatDate(currentGroup.exchangeDate);

        document.getElementById("groupRole").textContent =
            currentRole;

        document.getElementById("groupStatus").textContent =
            currentGroup.status;

        document.getElementById("workspaceMessage").textContent =
            currentRole === "ORGANIZER"
                ? "You're hosting this Christmas exchange. Let the magic begin!"
                : "Your Christmas exchange awaits. Get your wishlist ready!";

        // Organizer controls

        document.getElementById("organizerSection").hidden =
            currentRole !== "ORGANIZER";

        // Load personal wishlist

        await loadWishlist();

        // Load participants and wishlist completion

        await loadParticipants();

        // Assignment controls

        const drawButton = document.getElementById("drawButton");

        if (currentGroup.status === "DRAWN") {

            document.getElementById("assignmentSection").hidden = false;

            if (drawButton) {
                drawButton.disabled = true;
                drawButton.textContent = "Draw Completed";
            }

        } else {

            document.getElementById("assignmentSection").hidden = true;

            if (drawButton) {
                drawButton.disabled = true;
                drawButton.textContent = "Checking Readiness...";
            }
        }

        updateDrawReadiness();

        clearError();

    } catch (error) {

        console.error("Workspace error:", error);

        if (
            error.message.toLowerCase().includes("session") ||
            error.name === "NotAuthorizedException"
        ) {
            window.location.replace("login.html");
            return;
        }

        showError(error.message);
    }
}

// ==========================================
// DATE FORMAT
// ==========================================

function formatDate(dateString) {

    if (!dateString) return "Not specified";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// ==========================================
// UPDATE WISHLIST PROGRESS UI
// ==========================================

function updateWishlistProgress() {

    const percentageElement =
        document.getElementById("wishlistProgressPercentage");

    const progressBar =
        document.getElementById("wishlistProgressBar");

    const progressFill =
        document.getElementById("wishlistProgressFill");

    const completedElement =
        document.getElementById("wishlistCompletedCount");

    const pendingElement =
        document.getElementById("wishlistPendingCount");

    const messageElement =
        document.getElementById("wishlistProgressMessage");

    if (
        !percentageElement ||
        !progressBar ||
        !progressFill ||
        !completedElement ||
        !pendingElement ||
        !messageElement
    ) {
        return;
    }

    const safePercentage = Math.min(
        100,
        Math.max(0, completionPercentage)
    );

    percentageElement.textContent = `${safePercentage}%`;

    progressFill.style.width = `${safePercentage}%`;

    progressBar.setAttribute(
        "aria-valuenow",
        String(safePercentage)
    );

    completedElement.textContent =
        `${wishlistCompleted} submitted`;

    pendingElement.textContent =
        `${wishlistPending} pending`;

    if (participantCount === 0) {

        messageElement.textContent =
            "Waiting for participants to join this exchange.";

    } else if (allWishlistsCompleted) {

        messageElement.textContent =
            "Everyone has submitted their wishlist. The exchange is almost ready! 🎄";

    } else {

        messageElement.textContent =
            `${wishlistPending} participant(s) still need to submit their wishlist.`;
    }
}

// ==========================================
// LOAD PARTICIPANTS
// ==========================================

async function loadParticipants() {

    const list = document.getElementById("participantsList");
    const countElement = document.getElementById("participantsCount");
    const message = document.getElementById("participantsMessage");
    const refreshButton =
        document.getElementById("refreshParticipantsButton");

    if (!list || !countElement || !message) return;

    if (refreshButton) {
        refreshButton.disabled = true;
        refreshButton.textContent = "Refreshing...";
    }

    list.innerHTML = `
        <p class="participants-empty">
            Loading participants...
        </p>
    `;

    message.textContent = "";

    try {

        const result = await apiRequest(
            `/groups/participants?groupId=${encodeURIComponent(groupId)}`,
            "POST"
        );

        const participants = result.participants || [];

        participantCount = Number(
            result.count ?? participants.length
        );

        wishlistCompleted = Number(
            result.wishlistCompleted ?? 0
        );

        wishlistPending = Number(
            result.wishlistPending ?? participantCount
        );

        completionPercentage = Number(
            result.completionPercentage ?? 0
        );

        allWishlistsCompleted =
            result.allWishlistsCompleted === true;

        countElement.textContent = participantCount;

        // Update completion progress

        updateWishlistProgress();

        // Update draw readiness

        updateDrawReadiness();

        if (participants.length === 0) {

            list.innerHTML = `
                <p class="participants-empty">
                    No participants have joined yet.
                </p>
            `;

            return;
        }

        // Render participant list

        list.innerHTML = participants.map(participant => {

            const name = participant.name || "Participant";
            const role = participant.role || "MEMBER";

            const initial = escapeHTML(
                name.trim().charAt(0).toUpperCase() || "?"
            );

            const hasWishlist = participant.hasWishlist === true;

            const statusHTML = hasWishlist
                ? `
                    <span class="participant-status completed">
                        ✓ Submitted
                    </span>
                `
                : `
                    <span class="participant-status pending">
                        ◷ Pending
                    </span>
                `;

            return `
                <article class="participant-item">

                    <div class="participant-avatar">
                        ${initial}
                    </div>

                    <div class="participant-info">

                        <span class="participant-name">
                            ${escapeHTML(name)}
                        </span>

                        <span class="participant-role">
                            ${escapeHTML(
                                role === "ORGANIZER"
                                    ? "ORGANIZER"
                                    : "MEMBER"
                            )}
                        </span>

                    </div>

                    ${statusHTML}

                </article>
            `;

        }).join("");

        message.textContent =
            "Participant list updated successfully. 🎄";

    } catch (error) {

        console.error("Participants loading error:", error);

        participantCount = 0;
        wishlistCompleted = 0;
        wishlistPending = 0;
        completionPercentage = 0;
        allWishlistsCompleted = false;

        countElement.textContent = "—";

        list.innerHTML = `
            <p class="participants-empty">
                Unable to load participants.
            </p>
        `;

        message.textContent =
            error.message || "Unable to retrieve participants.";

        updateWishlistProgress();

        // Never allow a draw if participant data cannot be verified

        updateDrawReadiness();

    } finally {

        if (refreshButton) {
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh Participants";
        }
    }
}

// ==========================================
// DRAW READINESS
// ==========================================

function updateDrawReadiness() {

    const title =
        document.getElementById("drawReadinessTitle");

    const message =
        document.getElementById("drawReadinessMessage");

    const count =
        document.getElementById("drawParticipantCount");

    const button =
        document.getElementById("drawButton");

    if (!title || !message || !count || !button) return;

    count.textContent =
        `Participants: ${participantCount} | Wishlists: ${wishlistCompleted}/${participantCount}`;

    // Only organizers can conduct the draw

    if (currentRole !== "ORGANIZER") {
        button.disabled = true;
        return;
    }

    // Draw already completed

    if (currentGroup?.status === "DRAWN") {

        title.textContent = "Draw already completed 🎄";

        message.textContent =
            "The Secret Santa assignments have already been generated.";

        button.disabled = true;
        button.textContent = "Draw Completed";

        return;
    }

    // Group must be OPEN

    if (currentGroup?.status !== "OPEN") {

        title.textContent = "Draw currently unavailable";

        message.textContent =
            "This exchange is not currently open for the draw.";

        button.disabled = true;
        button.textContent = "Draw Unavailable";

        return;
    }

    // At least two participants

    if (participantCount < 2) {

        title.textContent = "Waiting for more participants";

        message.textContent =
            "At least 2 active participants are required before the draw.";

        button.disabled = true;
        button.textContent = "Waiting for Participants";

        return;
    }

    // Every participant must submit a wishlist

    if (!allWishlistsCompleted || wishlistPending > 0) {

        title.textContent = "Waiting for wishlist submissions";

        message.textContent =
            `${wishlistPending} participant(s) still need to submit their wishlist. The draw will unlock once everyone is ready.`;

        button.disabled = true;
        button.textContent = "Waiting for Wishlists";

        return;
    }

    // All conditions satisfied

    title.textContent = "Your group is ready! 🎉";

    message.textContent =
        "Everyone has joined and submitted their wishlist. You can now conduct the Secret Santa draw.";

    button.disabled = false;
    button.textContent = "Conduct Secret Santa Draw";
}

// ==========================================
// LOAD PERSONAL WISHLIST
// ==========================================

async function loadWishlist() {

    try {

        const result = await apiRequest(
            "/groups/my-wishlist",
            "POST",
            { groupId }
        );

        const items = result.wishlist || result.items || [];

        document.getElementById("wishlistInput").value =
            items.join("\n");

        updateWishlistCount();

        document.getElementById("wishlistMessage").textContent =
            items.length
                ? "Your saved wishlist has been loaded! 🎁"
                : "You haven't added any gifts yet.";

    } catch (error) {

        console.error("Wishlist loading error:", error);

        document.getElementById("wishlistMessage").textContent =
            error.message || "Unable to load your wishlist.";
    }
}

// ==========================================
// WISHLIST COUNTER
// ==========================================

function updateWishlistCount() {

    const input = document.getElementById("wishlistInput");

    const items = input.value
        .split("\n")
        .map(item => item.trim())
        .filter(Boolean);

    document.getElementById("wishlistCount").textContent =
        `${items.length} / 20 gifts`;
}

// ==========================================
// SAVE WISHLIST
// ==========================================

async function saveWishlist() {

    const button =
        document.getElementById("saveWishlistButton");

    const message =
        document.getElementById("wishlistMessage");

    const items = document.getElementById("wishlistInput").value
        .split("\n")
        .map(item => item.trim())
        .filter(Boolean);

    if (items.length > 20) {
        message.textContent =
            "You can add a maximum of 20 gift ideas.";
        return;
    }

    if (items.some(item => item.length > 200)) {
        message.textContent =
            "Each gift idea must be 200 characters or fewer.";
        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {

        await apiRequest(
            "/groups/wishlist",
            "POST",
            { groupId, items }
        );

        message.textContent =
            "Your wishlist has been saved! 🎁";

        // Refresh participant completion status immediately

        await loadParticipants();

    } catch (error) {

        console.error("Save wishlist error:", error);

        message.textContent = error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Save Wishlist";
    }
}

// ==========================================
// ORGANIZER: GET INVITATION CODE
// ==========================================

async function getInviteCode() {

    const button =
        document.getElementById("getInviteButton");

    const container =
        document.getElementById("inviteCodeContainer");

    const codeElement =
        document.getElementById("inviteCode");

    const message =
        document.getElementById("inviteMessage");

    if (currentRole !== "ORGANIZER") {
        message.textContent =
            "Only the organizer can access the invitation code.";
        return;
    }

    button.disabled = true;
    button.textContent = "Generating...";
    message.textContent = "";

    try {

        const result = await apiRequest(
            "/groups/invite",
            "POST",
            { groupId }
        );

        if (!result.inviteCode) {
            throw new Error("Invitation code was not returned.");
        }

        codeElement.textContent = result.inviteCode;
        container.hidden = false;

        message.textContent =
            "Invitation code retrieved successfully! 🎄";

    } catch (error) {

        console.error("Invite code error:", error);

        message.textContent =
            error.message || "Unable to retrieve invitation code.";

    } finally {

        button.disabled = false;
        button.textContent = "Generate Invitation Code";
    }
}

// ==========================================
// COPY INVITATION CODE
// ==========================================

async function copyInviteCode() {

    const code =
        document.getElementById("inviteCode").textContent;

    const message =
        document.getElementById("inviteMessage");

    if (!code || code === "--------") {
        message.textContent =
            "Generate an invitation code first.";
        return;
    }

    try {

        await navigator.clipboard.writeText(code);

        message.textContent =
            "Invitation code copied! Share it with your friends. 🎁";

    } catch (error) {

        console.error("Copy error:", error);

        message.textContent =
            "Unable to copy automatically. Please copy the code manually.";
    }
}

// ==========================================
// ORGANIZER: CONDUCT DRAW
// ==========================================

async function conductDraw() {

    const button =
        document.getElementById("drawButton");

    const message =
        document.getElementById("drawMessage");

    if (currentRole !== "ORGANIZER") {
        message.textContent =
            "Only the organizer can conduct the draw.";
        return;
    }

    if (currentGroup?.status !== "OPEN") {
        message.textContent =
            "This exchange has already been drawn.";
        return;
    }

    // Minimum participant validation

    if (participantCount < 2) {

        message.textContent =
            "At least 2 active participants are required.";

        updateDrawReadiness();

        return;
    }

    // Wishlist completion validation

    if (!allWishlistsCompleted || wishlistPending > 0) {

        message.textContent =
            "Everyone must submit their wishlist before the draw.";

        updateDrawReadiness();

        return;
    }

    const confirmed = window.confirm(
        "Are you sure you want to conduct the Secret Santa draw? " +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Conducting Draw...";

    try {

        // Refresh participant data before conducting the draw

        await loadParticipants();

        // Recheck readiness after refreshing

        if (
            participantCount < 2 ||
            !allWishlistsCompleted ||
            wishlistPending > 0
        ) {
            message.textContent =
                "The draw is not ready. Please check the wishlist submissions.";

            updateDrawReadiness();

            return;
        }

        const result = await apiRequest(
            "/groups/draw",
            "POST",
            { groupId }
        );

        message.textContent =
            result.message ||
            "Secret Santa draw completed successfully! 🎄";

        await loadWorkspace();

    } catch (error) {

        console.error("Draw error:", error);

        message.textContent = error.message;

        updateDrawReadiness();
    }
}

// ==========================================
// REVEAL PERSONAL ASSIGNMENT
// ==========================================

async function revealAssignment() {

    const button =
        document.getElementById("revealButton");

    const message =
        document.getElementById("assignmentMessage");

    if (currentGroup?.status !== "DRAWN") {
        message.textContent =
            "The organizer has not conducted the draw yet.";
        return;
    }

    button.disabled = true;
    button.textContent = "Revealing...";

    try {

        const result = await apiRequest(
            "/groups/my-assignment",
            "POST",
            { groupId }
        );

        const recipient = result.assignment || result;

        const name =
            recipient.recipientName ||
            recipient.name ||
            "Your Secret Santa recipient";

        const email =
            recipient.recipientEmail ||
            recipient.email ||
            "";

        document.getElementById("recipientName").textContent =
            name;

        document.getElementById("recipientEmail").textContent =
            email ? `Email: ${email}` : "";

        document.getElementById("assignmentResult").hidden = false;

        message.textContent =
            "Your assignment is ready! Keep it secret. 🤫";

        button.textContent = "Assignment Revealed";

    } catch (error) {

        console.error("Assignment error:", error);

        message.textContent = error.message;

        button.disabled = false;
        button.textContent = "Reveal My Assignment";
    }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    document.getElementById("wishlistInput")
        ?.addEventListener("input", updateWishlistCount);

    document.getElementById("saveWishlistButton")
        ?.addEventListener("click", saveWishlist);

    document.getElementById("drawButton")
        ?.addEventListener("click", conductDraw);

    document.getElementById("revealButton")
        ?.addEventListener("click", revealAssignment);

    document.getElementById("getInviteButton")
        ?.addEventListener("click", getInviteCode);

    document.getElementById("copyInviteButton")
        ?.addEventListener("click", copyInviteCode);

    document.getElementById("refreshParticipantsButton")
        ?.addEventListener("click", loadParticipants);

    loadWorkspace();
});
