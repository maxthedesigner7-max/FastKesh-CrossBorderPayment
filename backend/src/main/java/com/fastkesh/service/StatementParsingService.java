package com.fastkesh.service;

import com.fastkesh.service.BankReconciliationService.DepositRecord;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class StatementParsingService {

    public List<DepositRecord> parseCsv(MultipartFile file) throws Exception {
        List<DepositRecord> records = new ArrayList<>();
        
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream()))) {
            String line;
            boolean firstLine = true;
            
            while ((line = reader.readLine()) != null) {
                if (firstLine) {
                    firstLine = false;
                    continue; // Skip header
                }
                
                String[] parts = line.split(",");
                if (parts.length < 4) continue;

                String ref = parts[0].trim();
                BigDecimal amount = new BigDecimal(parts[1].trim());
                String currency = parts[2].trim().toUpperCase();
                String txnId = parts[3].trim();

                records.add(new DepositRecord(ref, amount, currency, txnId));
            }
        }
        return records;
    }
}
