package com.daytask.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required.")
            @Size(max = 100)
            String name,

            @NotBlank(message = "Email or mobile number is required.")
            @Size(max = 150)
            String identifier,

            @NotBlank(message = "Password is required.")
            @Size(min = 4, max = 100, message = "Password must be at least 4 characters.")
            String password,

            String provider
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email or mobile number is required.")
            String identifier,

            @NotBlank(message = "Password is required.")
            String password
    ) {}

    public record OAuthRequest(
            @NotBlank(message = "Provider is required.")
            String provider,

            @NotBlank(message = "Name is required.")
            String name,

            @NotBlank(message = "Identifier is required.")
            String identifier
    ) {}

    public record UserInfo(
            Long id,
            String name,
            String identifier,
            String provider,
            String role
    ) {}

    public record AuthResponse(
            String token,
            UserInfo user
    ) {}
}
