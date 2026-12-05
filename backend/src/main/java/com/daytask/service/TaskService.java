package com.daytask.service;

import com.daytask.dto.TaskRequest;
import com.daytask.dto.TaskSummary;
import com.daytask.model.Priority;
import com.daytask.model.Task;
import com.daytask.repository.TaskRepository;
import jakarta.persistence.EntityNotFoundException;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public List<Task> listTasks(
            Long ownerId,
            LocalDate date,
            LocalDate startDate,
            LocalDate endDate,
            String view,
            String status,
            Priority priority,
            String category,
            String query
    ) {
        LocalDate today = LocalDate.now();
        String normalizedStatus = status == null ? "all" : status.trim().toLowerCase(Locale.ROOT);
        String normalizedView = view == null ? "all" : view.trim().toLowerCase(Locale.ROOT);
        String normalizedCategory = category == null ? "" : category.trim().toLowerCase(Locale.ROOT);
        String normalizedQuery = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);

        return taskRepository.findByOwnerIdOrderByCompletedAscDueDateAscIdDesc(ownerId).stream()
                .filter(task -> matchesViewOrDate(task, date, startDate, endDate, normalizedView, today))
                .filter(task -> switch (normalizedStatus) {
                    case "active" -> !task.isCompleted();
                    case "completed" -> task.isCompleted();
                    default -> true;
                })
                .filter(task -> priority == null || task.getPriority() == priority)
                .filter(task -> normalizedCategory.isEmpty()
                        || "all".equals(normalizedCategory)
                        || task.getCategory().toLowerCase(Locale.ROOT).equals(normalizedCategory))
                .filter(task -> normalizedQuery.isEmpty()
                        || task.getTitle().toLowerCase(Locale.ROOT).contains(normalizedQuery)
                        || (task.getDescription() != null
                                && task.getDescription().toLowerCase(Locale.ROOT).contains(normalizedQuery))
                        || task.getCategory().toLowerCase(Locale.ROOT).contains(normalizedQuery))
                .toList();
    }

    private boolean matchesViewOrDate(
            Task task,
            LocalDate date,
            LocalDate startDate,
            LocalDate endDate,
            String view,
            LocalDate today
    ) {
        if ("waiting".equals(view)) {
            return task.isWaitingList();
        }
        if (date != null) {
            return !task.isWaitingList() && task.getDueDate().equals(date);
        }
        if (startDate != null && endDate != null) {
            return !task.isWaitingList()
                    && !task.getDueDate().isBefore(startDate)
                    && !task.getDueDate().isAfter(endDate);
        }
        return switch (view) {
            case "today" -> !task.isWaitingList() && task.getDueDate().equals(today);
            case "tomorrow" -> !task.isWaitingList() && task.getDueDate().equals(today.plusDays(1));
            case "upcoming" -> !task.isWaitingList() && task.getDueDate().isAfter(today);
            case "overdue" -> !task.isWaitingList() && !task.isCompleted() && task.getDueDate().isBefore(today);
            default -> true;
        };
    }

    @Transactional(readOnly = true)
    public TaskSummary getSummary(Long ownerId) {
        LocalDate today = LocalDate.now();
        List<Task> all = taskRepository.findByOwnerId(ownerId);

        long total = all.size();
        long completed = all.stream().filter(Task::isCompleted).count();
        long active = total - completed;
        long dueToday = all.stream().filter(t -> !t.isWaitingList() && t.getDueDate().equals(today)).count();
        long completedToday = all.stream()
                .filter(t -> !t.isWaitingList() && t.getDueDate().equals(today) && t.isCompleted())
                .count();
        long overdue = all.stream()
                .filter(t -> !t.isWaitingList() && !t.isCompleted() && t.getDueDate().isBefore(today))
                .count();

        return new TaskSummary(total, completed, active, dueToday, completedToday, overdue);
    }

    @Transactional
    public Task createTask(Long ownerId, TaskRequest request) {
        Task task = new Task();
        task.setOwnerId(ownerId);
        applyRequest(task, request);
        return taskRepository.save(task);
    }

    @Transactional
    public Task updateTask(Long ownerId, Long id, TaskRequest request) {
        Task task = findOwnedOrThrow(ownerId, id);
        applyRequest(task, request);
        return taskRepository.save(task);
    }

    @Transactional
    public Task toggleCompleted(Long ownerId, Long id) {
        Task task = findOwnedOrThrow(ownerId, id);
        task.setCompleted(!task.isCompleted());
        return taskRepository.save(task);
    }

    @Transactional
    public void deleteTask(Long ownerId, Long id) {
        Task task = findOwnedOrThrow(ownerId, id);
        taskRepository.delete(task);
    }

    private Task findOwnedOrThrow(Long ownerId, Long id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Task not found with id: " + id));
        if (!Objects.equals(task.getOwnerId(), ownerId)) {
            throw new AccessDeniedException("You do not have permission to access this task.");
        }
        return task;
    }

    private void applyRequest(Task task, TaskRequest request) {
        task.setTitle(request.title().trim());
        task.setDescription(request.description() == null ? "" : request.description().trim());
        task.setDueDate(request.dueDate());
        task.setPriority(request.priority() != null ? request.priority() : Priority.MEDIUM);
        String cat = request.category() != null ? request.category().trim() : "";
        task.setCategory(cat.isEmpty() ? "General" : cat);
        String st = request.startTime() != null ? request.startTime().trim() : "";
        task.setStartTime(st.isEmpty() ? null : st);
        task.setEstimatedMinutes(request.estimatedMinutes() != null ? request.estimatedMinutes() : 30);
        if (request.waitingList() != null) {
            task.setWaitingList(request.waitingList());
        }
        if (request.completed() != null) {
            task.setCompleted(request.completed());
        }
    }
}
