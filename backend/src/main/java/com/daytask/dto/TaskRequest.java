package com.daytask.dto;

import com.daytask.model.Priority;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TaskRequest(
        @NotBlank(message = "Task title is required.")
        @Size(max = 150, message = "Task title must be at most 150 characters.")
        String title,

        @Size(max = 1000, message = "Description must be at most 1000 characters.")
        String description,

        @NotNull(message = "Due date is required.")
        LocalDate dueDate,

        Priority priority,

        @Size(max = 50, message = "Category must be at most 50 characters.")
        String category,

        @Size(max = 10, message = "Start time must be at most 10 characters.")
        String startTime,

        @Min(value = 5, message = "Duration must be at least 5 minutes.")
        @Max(value = 1440, message = "Duration must be at most 1440 minutes.")
        Integer estimatedMinutes,

        Boolean waitingList,

        Boolean completed
) {
}
