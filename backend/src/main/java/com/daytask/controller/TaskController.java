package com.daytask.controller;

import com.daytask.dto.TaskRequest;
import com.daytask.dto.TaskSummary;
import com.daytask.model.AppUser;
import com.daytask.model.Priority;
import com.daytask.model.Task;
import com.daytask.service.TaskService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<Task> listTasks(
            @AuthenticationPrincipal AppUser user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String view,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q
    ) {
        return taskService.listTasks(user.getId(), date, startDate, endDate, view, status, priority, category, q);
    }

    @GetMapping("/summary")
    public TaskSummary getSummary(@AuthenticationPrincipal AppUser user) {
        return taskService.getSummary(user.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Task createTask(
            @AuthenticationPrincipal AppUser user,
            @Valid @RequestBody TaskRequest request
    ) {
        return taskService.createTask(user.getId(), request);
    }

    @PutMapping("/{id}")
    public Task updateTask(
            @AuthenticationPrincipal AppUser user,
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request
    ) {
        return taskService.updateTask(user.getId(), id, request);
    }

    @PatchMapping("/{id}/toggle")
    public Task toggleCompleted(
            @AuthenticationPrincipal AppUser user,
            @PathVariable Long id
    ) {
        return taskService.toggleCompleted(user.getId(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(
            @AuthenticationPrincipal AppUser user,
            @PathVariable Long id
    ) {
        taskService.deleteTask(user.getId(), id);
    }
}
