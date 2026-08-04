package com.hostel.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostel.dto.ExpenseDashboardDTO;
import com.hostel.entity.Expense;
import com.hostel.service.ExpenseService;

@RestController
@RequestMapping("/api/expense")
public class ExpenseController {

    @Autowired
    private ExpenseService expenseService;
    
   
    @PostMapping("/save")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public Expense saveExpense(@RequestBody Expense expense) {
        return expenseService.saveExpense(expense);
    }


    @GetMapping("/getAll")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public List<Expense> getAllExpenses() {
        return expenseService.getAllExpenses();
    }

   
    @GetMapping("/get/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public Expense getExpenseById(@PathVariable Integer id) {
        return expenseService.getExpenseById(id);
    }

   
    @PutMapping("/update/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public Expense updateExpense(@PathVariable Integer id,
                                 @RequestBody Expense expense) {

        return expenseService.updateExpense(id, expense);
    }
   
    
    @DeleteMapping("/delete/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public String deleteExpense(@PathVariable Integer id) {
        return expenseService.deleteExpense(id);
    }
    
    
   
    @GetMapping("/dashboard/{branchId}") 
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    public ExpenseDashboardDTO getDashboard(
            @PathVariable long branchId){

        return expenseService.getExpenseDashboard(branchId);

    }

}