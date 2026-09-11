package com.fastkesh.repository;

import com.fastkesh.entity.SupportTicket;
import com.fastkesh.entity.TicketStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SupportTicketRepository extends JpaRepository<SupportTicket, UUID>, JpaSpecificationExecutor<SupportTicket> {
    List<SupportTicket> findByCustomerEmailOrderByCreatedAtDesc(String email);
    List<SupportTicket> findByStatusOrderByCreatedAtDesc(TicketStatus status);
    List<SupportTicket> findByTransactionId(UUID transactionId);

    @org.springframework.data.jpa.repository.Query("select t.status, count(t) from SupportTicket t group by t.status")
    java.util.List<Object[]> countByStatus();
}
