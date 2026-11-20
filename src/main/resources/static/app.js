const reportsList = document.getElementById("reports-list");
const reportForm = document.getElementById("new-report-form");
const formMessage = document.getElementById("form-message");
const statusFilter = document.getElementById("status-filter");
const reportCount = document.getElementById("report-count");
const searchInput = document.getElementById("search-input");
const detailsPopup = document.getElementById("report-details-popup");
const detailsContent = document.getElementById("report-details-content");
const closeDetailsPopup = document.getElementById("close-details-popup");
const locationSuggestions = document.getElementById("campus-location-options");
let reports = [
    {
        id: 1,
        location: "Temple Library",
        category: "Broken Elevator",
        description: "The elevator is not working.",
        status: "ACTIVE",
        createdAt: new Date().toISOString(),
        activeConfirmations: 0,
        resolvedConfirmations: 0
    }
];

async function loadReports() {
    function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"' && inQuotes && next === '"') {
            field += '"';
            i++;
        } else if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
            row.push(field);
            field = "";
        } else if ((char === "\n" || char === "\r") && !inQuotes) {
            if (char === "\r" && next === "\n") i++;
            row.push(field);
            rows.push(row);
            row = [];
            field = "";
        } else {
            field += char;
        }
    }

    if (field || row.length) {
        row.push(field);
        rows.push(row);
    }

    const headers = (rows.shift() || []).map(value =>
        value.trim().replace(/^\uFEFF/, "")
    );

    return rows
        .filter(values => values.some(value => value.trim()))
        .map(values =>
            Object.fromEntries(
                headers.map((header, index) => [
                    header,
                    (values[index] || "").trim()
                ])
            )
        );
}

async function loadLocationSuggestions() {
    const sources = [
        {
            file: "./TU_Accessible_Entrances.csv",
            column: "Building Name"
        },
        {
            file: "./TU Handicap Parking.csv",
            column: "Lot/Building Name"
        }
    ];

    const names = new Set();

    for (const source of sources) {
        try {
            const response = await fetch(source.file);
            if (!response.ok) throw new Error(`Could not load ${source.file}`);

            const records = parseCSV(await response.text());

            for (const record of records) {
                const name = record[source.column]?.trim();

                if (
                    name &&
                    name.toLowerCase() !== "ramp" &&
                    name.toLowerCase() !== "not managed by temple"
                ) {
                    names.add(name);
                }
            }
        } catch (error) {
            console.warn(error.message);
        }
    }

    locationSuggestions.replaceChildren();

    [...names].sort((a, b) => a.localeCompare(b)).forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        locationSuggestions.append(option);
    });
}
    reportsList.innerHTML = '<p class="empty-state">Loading campus reports…</p>';

    try {
        const response = await fetch("/api/reports");
        if (!response.ok) throw new Error("Could not load reports.");
        reports = await response.json();
        renderReports();
        loadLocationSuggestions();
    } catch (error) {
        reportsList.innerHTML = '<p class="empty-state">Unable to load reports. Check that the server is running, then refresh.</p>';
    }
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
        reportsList.innerHTML = '<p class="empty-state">No reports match this filter.</p>';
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
                        <h3 class="report-location">${escapeHtml(report.location)}</h3>
                        <p class="report-category">${escapeHtml(report.category)}</p>
                    </div>
                    <span class="status ${resolved ? "status-resolved" : "status-active"}">
                        ${resolved ? "RESOLVED" : "ACTIVE"}
                    </span>
                </div>
                <p class="report-description">${escapeHtml(report.description)}</p>
                <p class="card-meta">Reported ${escapeHtml(created)}</p>
                <div class="confirmation-counts">
                    <span>✓ ${report.activeConfirmations} active confirmations</span>
                    <span>✓ ${report.resolvedConfirmations} resolved confirmations</span>
                </div>
                <div class="card-actions">
                    <button class="button button-outline" type="button"
                            data-action="active" data-id="${report.id}">
                        Still active
                    </button>
                    <button class="button button-resolved" type="button"
                            data-action="resolved" data-id="${report.id}">
                        Mark resolved
                    </button>
                </div>
                <button class="button view-details-btn" type="button"
        data-action="details" data-id="${report.id}">
    View Details
</button>
            </article>
        `;
    }).join("");
}

// Escape user-submitted text before inserting it into the page.
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

reportForm.addEventListener("submit", async event => {
    event.preventDefault();
    formMessage.textContent = "";
    formMessage.classList.remove("error");

    const formData = new FormData(reportForm);
    const newReport = {
        location: formData.get("location"),
        category: formData.get("category"),
        description: formData.get("description")
    };

    const submitButton = reportForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        const response = await fetch("/api/reports", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newReport)
        });

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}));
            throw new Error(errorBody.message || "The report could not be submitted.");
        }

        reportForm.reset();
        formMessage.textContent = "Your report has been submitted.";
        statusFilter.value = "ALL";
        await loadReports();
    } catch (error) {
        formMessage.textContent = error.message;
        formMessage.classList.add("error");
    } finally {
        submitButton.disabled = false;
    }
});

reportsList.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const reportId = button.dataset.id;
    const action = button.dataset.action;
    if (action === "details") {
        const report = reports.find(r => String(r.id) === String(reportId));
        if (!report) return;

        detailsContent.innerHTML = `
        <p><strong>Location:</strong> ${escapeHtml(report.location)}</p>
        <p><strong>Category:</strong> ${escapeHtml(report.category)}</p>
        <p><strong>Description:</strong> ${escapeHtml(report.description)}</p>
        <p><strong>Status:</strong> ${escapeHtml(report.status)}</p>
    `;

        detailsPopup.showModal();
        return;
    }
    const endpoint = action === "active" ? "confirm-active" : "confirm-resolved";

    button.disabled = true;
    try {
        const response = await fetch(`/api/reports/${reportId}/${endpoint}`, {
            method: "POST"
        });
        if (!response.ok) throw new Error("Could not update this report.");
        await loadReports();
    } catch (error) {
        alert(error.message);
        button.disabled = false;
    }
});

statusFilter.addEventListener("change", renderReports);
searchInput.addEventListener("input", renderReports);
document.getElementById("refresh-button").addEventListener("click", loadReports);

renderReports();
closeDetailsPopup.addEventListener("click", () => {
    detailsPopup.close();
});