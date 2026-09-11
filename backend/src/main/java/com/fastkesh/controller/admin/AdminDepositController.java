package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.Deposit;
import com.fastkesh.repository.DepositRepository;
import com.fastkesh.util.Paging;
import org.springframework.data.domain.Sort;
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
    public PageResponse<Deposit> listDeposits(@RequestParam(required = false) Integer page,
                                              @RequestParam(required = false) Integer size) {
        return PageResponse.of(depositRepo.findAll(Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }
}
