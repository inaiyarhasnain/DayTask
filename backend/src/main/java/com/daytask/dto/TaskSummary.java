package com.daytask.dto;

public record TaskSummary(
        long total,
        long completed,
        long active,
        long dueToday,
        long completedToday,
        long overdue
) {
}
