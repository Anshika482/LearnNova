package com.learnova.common;

import com.learnova.entity.AuditLog;
import com.learnova.entity.User;
import com.learnova.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void log(User actor, String action, String entityType, Object entityId, String details) {
        AuditLog entry = new AuditLog();
        if (actor != null) {
            entry.setActorId(actor.getId());
            entry.setActorEmail(actor.getEmail());
            entry.setActorRole(actor.getRole().name());
            entry.setDemo(actor.isDemo());
        }
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId == null ? null : String.valueOf(entityId));
        entry.setDetails(details != null && details.length() > 950 ? details.substring(0, 950) : details);
        auditLogRepository.save(entry);
    }
}
