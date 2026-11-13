package main.templeaccess.model;

import java.time.LocalDateTime;

public class AccessibilityReport {
    private Long id;
    private String location;
    private String category;
    private String description;
    private String status;
    private int activeConfirmations;
    private int resolvedConfirmations;
    private LocalDateTime createdAt;

    public AccessibilityReport() {}

    public AccessibilityReport(Long id, String location, String category,
                               String description, String status,
                               int activeConfirmations, int resolvedConfirmations,
                               LocalDateTime createdAt) {
        this.id = id;
        this.location = location;
        this.category = category;
        this.description = description;
        this.status = status;
        this.activeConfirmations = activeConfirmations;
        this.resolvedConfirmations = resolvedConfirmations;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getActiveConfirmations() { return activeConfirmations; }
    public void setActiveConfirmations(int activeConfirmations) { this.activeConfirmations = activeConfirmations; }
    public int getResolvedConfirmations() { return resolvedConfirmations; }
    public void setResolvedConfirmations(int resolvedConfirmations) { this.resolvedConfirmations = resolvedConfirmations; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
