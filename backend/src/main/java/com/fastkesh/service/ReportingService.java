package com.fastkesh.service;

import com.fastkesh.entity.Transaction;
import com.fastkesh.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.util.List;


@Service
public class ReportingService {

    private final TransactionRepository txnRepo;

    public ReportingService(TransactionRepository txnRepo) {
        this.txnRepo = txnRepo;
    }

    public String generateTransactionCsv() {
        List<Transaction> txns = txnRepo.findAll();
        StringBuilder csv = new StringBuilder();
        csv.append("ID,External ID,Merchant ID,USD Amount,Target Currency,Target Amount,State,Created At\n");

        for (Transaction t : txns) {
            csv.append(t.getId()).append(",")
               .append(t.getExternalId()).append(",")
               .append(t.getMerchantId()).append(",")
               .append(t.getUsdAmount()).append(",")
               .append(t.getTargetCurrency()).append(",")
               .append(t.getTargetAmount()).append(",")
               .append(t.getState()).append(",")
               .append(t.getCreatedAt()).append("\n");
        }

        return csv.toString();
    }
}
