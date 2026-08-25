package com.fastkesh.service;

import com.fastkesh.entity.AuditAction;
import com.fastkesh.entity.AuditLog;
import com.fastkesh.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Optional;

/**
 * AuditService — Centralized auditing system.
 *
 * Automatically extracts:
 * - Performer Email (from SecurityContext)
 * - Performer Name (from SecurityContext or SYSTEM)
 * - Client IP Address
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepo;

    /**
     * Core logging method with full context.
     */
    @Transactional
    public void log(String actionName, String targetType, String targetId, String details) {
        String email = "SYSTEM";
        String name = "SYSTEM";
        
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()) {
                email = auth.getName();
                name = auth.getName(); // Fallback to email as name if not available in principal
            }
        } catch (Exception e) {
            log.warn("Failed to extract user context for auditing", e);
        }

        String ip = "0.0.0.0";
        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest request = attrs.getRequest();
                ip = request.getRemoteAddr();
                // Check for X-Forwarded-For if behind a proxy
                String forwarded = request.getHeader("X-Forwarded-For");
                if (forwarded != null && !forwarded.isEmpty()) {
                    ip = forwarded.split(",")[0];
                }
            }
        } catch (Exception e) {
            log.warn("Failed to extract IP context for auditing", e);
        }

        AuditAction action = AuditAction.SYSTEM_CONFIG_CHANGE;
        try {
            action = AuditAction.valueOf(actionName);
        } catch (IllegalArgumentException e) {
            log.warn("Unknown audit action string: {}. Using fallback.", actionName);
        }

        AuditLog auditLog = new AuditLog();
        auditLog.setPerformerEmail(email);
        auditLog.setPerformerName(name);
        auditLog.setAction(action);
        auditLog.setTargetType(targetType);
        auditLog.setTargetId(targetId);
        auditLog.setDetails(details);
        auditLog.setIpAddress(ip);
        
        auditLogRepo.save(auditLog);
        log.info("📊 [Audit] {} | By: {} | Target: {}/{}", action, email, targetType, targetId);
    }

    /**
     * Simplified log without details.
     */
    @Transactional
    public void log(String actionName, String targetType, String targetId) {
        log(actionName, targetType, targetId, null);
    }

    /**
     * Log using Enum directly.
     */
    @Transactional
    public void log(AuditAction action, String targetType, String targetId, String details) {
        log(action.name(), targetType, targetId, details);
    }

    @Transactional
    public void log(AuditAction action, String details) {
        log(action.name(), "SYSTEM", "0", details);
    }
}
