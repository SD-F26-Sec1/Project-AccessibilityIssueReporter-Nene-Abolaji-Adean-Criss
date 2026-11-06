package main.templeaccess.controller;

import edu.temple.templeaccess.model.AccessibilityReport;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin // Useful if you later serve the frontend from a separate development server.
public class ReportController {

    private final ConcurrentHashMap<Long, AccessibilityReport> reports = new ConcurrentHashMap<>();
    private final AtomicLong nextId = new AtomicLong(1);

    public ReportController() {
        addSeedReport("Charles Library, main entrance", "Elevator",
                "The elevator near the main entrance is not working.");
        addSeedReport("SERC, east entrance", "Automatic door",
                "The automatic door button does not open the east entrance door.");
        addSeedReport("Student Center, ground floor", "Ramp",
                "A delivery cart is blocking part of the accessible route.");
    }

    private void addSeedReport(String location, String category, String description) {
        long id = nextId.getAndIncrement();
        reports.put(id, new AccessibilityReport(
                id, location, category, description, "ACTIVE", 1, 0, LocalDateTime.now()
        ));
    }

    @GetMapping
    public List<AccessibilityReport> getAllReports() {
        return reports.values().stream()
                .sorted(Comparator.comparing(AccessibilityReport::getCreatedAt).reversed())
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccessibilityReport createReport(@RequestBody NewReportRequest request) {
        if (request.location() == null || request.location().isBlank()
                || request.category() == null || request.category().isBlank()
                || request.description() == null || request.description().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Location, category, and description are required.");
        }

        long id = nextId.getAndIncrement();
        AccessibilityReport report = new AccessibilityReport(
                id,
                request.location().trim(),
                request.category().trim(),
                request.description().trim(),
                "ACTIVE",
                0,
                0,
                LocalDateTime.now()
        );
        reports.put(id, report);
        return report;
    }

    @PostMapping("/{id}/confirm-active")
    public AccessibilityReport confirmActive(@PathVariable Long id) {
        AccessibilityReport report = findReport(id);
        synchronized (report) {
            report.setActiveConfirmations(report.getActiveConfirmations() + 1);
            report.setStatus("ACTIVE");
        }
        return report;
    }

    @PostMapping("/{id}/confirm-resolved")
    public AccessibilityReport confirmResolved(@PathVariable Long id) {
        AccessibilityReport report = findReport(id);
        synchronized (report) {
            report.setResolvedConfirmations(report.getResolvedConfirmations() + 1);
            // For this demo, one resolved confirmation changes the displayed status.
            report.setStatus("RESOLVED");
        }
        return report;
    }

    private AccessibilityReport findReport(Long id) {
        AccessibilityReport report = reports.get(id);
        if (report == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found.");
        }
        return report;
    }

    public record NewReportRequest(String location, String category, String description) {}
}
