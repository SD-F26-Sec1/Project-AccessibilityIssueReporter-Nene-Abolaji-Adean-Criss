const reportsList = document.getElementById("reports-list");
const reportForm = document.getElementById("new-report-form");
const formMessage = document.getElementById("form-message");
const statusFilter = document.getElementById("status-filter");
const reportCount = document.getElementById("report-count");
const searchInput = document.getElementById("search-input");
const detailsPopup = document.getElementById("report-details-popup");
const detailsContent = document.getElementById("report-details-content");
const closeDetailsPopup = document.getElementById("close-details-popup");

// Demo only: saves reports in this browser, not a shared database.
const STORAGE_KEY = "templeaccess-demo-reports-v1";
let reports = [];

function saveReports(updatedReports) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReports));
    reports = updatedReports;
}

function loadReports() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        reports = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(reports)) {
            throw new Error("Invalid saved reports.");
        }

        renderReports();
    } catch (error) {
        reportsList.textContent =
            "Unable to read saved demo reports. Check browser storage permissions.";
    }
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function renderReports() {
    const selectedStatus = statusFilter.value;
    const searchText = searchInput.value.trim().toLowerCase();

    const visibleReports = reports.filter(report =>
        (selectedStatus === "ALL" || report.status === selectedStatus) &&
        String(report.location).toLowerCase().includes(searchText)
    );

    reportCount.textContent = `${visibleReports.length} shown`;

    if (visibleReports.length === 0) {
        reportsList.innerHTML =
            '<p class="empty-state">No reports match this filter.</p>';
        return;
    }

    reportsList.innerHTML = visibleReports.map(report => {
        const resolved = report.status === "RESOLVED";
        const created = report.createdAt
            ? new Date(report.createdAt).toLocaleString()
            : "Date unavailable";

        return `
            <article class="report-card">
                <div class="card-top">
                    <div>
                        <h3 class="report-location">
                            ${escapeHtml(report.location)}
                        </h3>
                        <p class="report-category">
                            ${escapeHtml(report.category)}
                        </p>
                    </div>

                    <span class="status ${
                        resolved ? "status-resolved" : "status-active"
                    }">
                        ${resolved ? "RESOLVED" : "ACTIVE"}
                    </span>
                </div>

                <p class="report-description">
                    ${escapeHtml(report.description)}
                </p>

                <p class="card-meta">
                    Reported ${escapeHtml(created)}
                </p>

                <div class="confirmation-counts">
                    <span>
                        ✓ ${escapeHtml(report.activeConfirmations)}
                        active confirmations
                    </span>
                    <span>
                        ✓ ${escapeHtml(report.resolvedConfirmations)}
                        resolved confirmations
                    </span>
                </div>

                <div class="card-actions">
                    <button class="button button-outline"
                            type="button"
                            data-action="active"
                            data-id="${escapeHtml(report.id)}">
                        Still active
                    </button>

                    <button class="button button-resolved"
                            type="button"
                            data-action="resolved"
                            data-id="${escapeHtml(report.id)}">
                        Mark resolved
                    </button>
                </div>

                <button class="button view-details-btn"
                        type="button"
                        data-action="details"
                        data-id="${escapeHtml(report.id)}">
                    View Details
                </button>

                <button class="button button-outline"
                        type="button"
                        data-action="delete"
                        data-id="${escapeHtml(report.id)}">
                    Delete report
                </button>
            </article>
        `;
    }).join("");
}

reportForm.addEventListener("submit", event => {
    event.preventDefault();
    formMessage.textContent = "";
    formMessage.classList.remove("error");

    const formData = new FormData(reportForm);

    const newReport = {
        location: String(formData.get("location") || "").trim(),
        category: String(formData.get("category") || "").trim(),
        description: String(formData.get("description") || "").trim()
    };

    const submitButton = reportForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        if (
            !newReport.location ||
            !newReport.category ||
            !newReport.description
        ) {
            throw new Error("Please complete all report fields.");
        }

        const report = {
            ...newReport,
            id: crypto.randomUUID(),
            status: "ACTIVE",
            createdAt: new Date().toISOString(),
            activeConfirmations: 0,
            resolvedConfirmations: 0
        };

        saveReports([report, ...reports]);

        reportForm.reset();
        statusFilter.value = "ALL";
        searchInput.value = "";

        formMessage.textContent = "Your report has been saved.";

        renderReports();
    } catch (error) {
        formMessage.textContent = error.message;
        formMessage.classList.add("error");
    } finally {
        submitButton.disabled = false;
    }
});

reportsList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const reportId = button.dataset.id;
    const action = button.dataset.action;

    const report = reports.find(item => String(item.id) === reportId);
    if (!report) return;

    if (action === "delete") {
        if (!confirm("Delete this report? This cannot be undone.")) {
            return;
        }

        try {
            const remainingReports = reports.filter(
                item => String(item.id) !== reportId
            );

            saveReports(remainingReports);
            renderReports();
        } catch (error) {
            alert("Unable to delete this report: " + error.message);
        }

        return;
    }

    if (action === "details") {
        detailsContent.innerHTML = `
            <p><strong>Location:</strong>
                ${escapeHtml(report.location)}
            </p>
            <p><strong>Category:</strong>
                ${escapeHtml(report.category)}
            </p>
            <p><strong>Description:</strong>
                ${escapeHtml(report.description)}
            </p>
            <p><strong>Status:</strong>
                ${escapeHtml(report.status)}
            </p>
        `;

        detailsPopup.showModal();
        return;
    }

    if (action !== "active" && action !== "resolved") return;

    try {
        const updatedReports = reports.map(item => {
            if (String(item.id) !== reportId) return item;

            return {
                ...item,
                status: action === "active" ? "ACTIVE" : "RESOLVED",
                activeConfirmations:
                    item.activeConfirmations + (action === "active" ? 1 : 0),
                resolvedConfirmations:
                    item.resolvedConfirmations + (action === "resolved" ? 1 : 0)
            };
        });

        saveReports(updatedReports);
        renderReports();
    } catch (error) {
        alert("Unable to save this update: " + error.message);
    }
});

statusFilter.addEventListener("change", renderReports);
searchInput.addEventListener("input", renderReports);

document.getElementById("refresh-button")
    .addEventListener("click", loadReports);

closeDetailsPopup.addEventListener("click", () => {
    detailsPopup.close();
});

loadReports();