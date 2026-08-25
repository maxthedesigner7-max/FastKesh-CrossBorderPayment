package com.fastkesh.controller.admin;

import com.fastkesh.entity.Deposit;
import com.fastkesh.repository.DepositRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/deposits")
public class AdminDepositController {

    private final DepositRepository depositRepo;

    public AdminDepositController(DepositRepository depositRepo) {
        this.depositRepo = depositRepo;
    }

    @GetMapping
    public List<Deposit> listDeposits() {
        // In a real system, we would add pagination and filtering here.
        return depositRepo.findAll();
    }
}
