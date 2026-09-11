package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.SupportTicketRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SupportService {

    private final SupportTicketRepository ticketRepo;
    private final NotificationService notificationService;

    @Transactional
    public SupportTicket createTicket(String email, String name, String subject, String message, UUID transactionId) {
        SupportTicket ticket = new SupportTicket();
        ticket.setCustomerEmail(email);
        ticket.setCustomerName(name);
        ticket.setSubject(subject);
        ticket.setMessage(message);
        ticket.setTransactionId(transactionId);
        
        SupportTicket saved = ticketRepo.save(ticket);
        
        // Notify Admins
        notificationService.broadcast(
            "New Support Ticket: " + subject,
            "Customer " + name + " (" + email + ") submitted a new query.",
            Notification.NotificationType.INFO
        );
        
        return saved;
    }

    @Transactional
    public SupportTicket addResponse(UUID ticketId, String message, String senderName, String senderEmail, boolean isFromAdmin) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        
        TicketResponse response = new TicketResponse();
        response.setMessage(message);
        response.setSenderName(senderName);
        response.setSenderEmail(senderEmail);
        response.setFromAdmin(isFromAdmin);
        
        ticket.getResponses().add(response);
        ticket.setStatus(isFromAdmin ? TicketStatus.IN_PROGRESS : TicketStatus.OPEN);
        
        if (isFromAdmin) {
            // Notify Customer (Mocked email logic)
            // In real app: emailService.send(ticket.getCustomerEmail(), "New reply on your ticket", message);
        } else {
            // Notify Admins
            notificationService.broadcast(
                "New Response on Ticket: " + ticket.getSubject(),
                "Customer replied: " + (message.length() > 50 ? message.substring(0, 50) + "..." : message),
                Notification.NotificationType.INFO
            );
        }
        
        return ticketRepo.save(ticket);
    }

    @Transactional
    public void updateStatus(UUID ticketId, TicketStatus status) {
        ticketRepo.findById(ticketId).ifPresent(t -> {
            t.setStatus(status);
            ticketRepo.save(t);
        });
    }

    /** Newest first. {@code q}: customer, subject or transaction reference. */
    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<SupportTicket> getTickets(TicketStatus status, String q,
                                                                          Integer page, Integer size) {
        var spec = com.fastkesh.util.Specs.<SupportTicket>all(com.fastkesh.util.Specs.eq("status", status),
                com.fastkesh.util.Specs.search(q, "customerEmail", "customerName", "subject", "transactionExternalId"));
        var tickets = ticketRepo.findAll(spec, com.fastkesh.util.Paging.of(page, size,
                org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")));
        // Force-initialise the lazy `responses` of this page's tickets while the
        // session is open, so Jackson can serialise them after the transaction closes.
        tickets.forEach(t -> t.getResponses().size());
        return tickets;
    }

    @Transactional(readOnly = true)
    public List<Object[]> countByStatus() {
        return ticketRepo.countByStatus();
    }

    @Transactional(readOnly = true)
    public SupportTicket getTicket(UUID id) {
        SupportTicket ticket = ticketRepo.findById(id).orElseThrow();
        ticket.getResponses().size(); // force-init lazy collection
        return ticket;
    }
}
