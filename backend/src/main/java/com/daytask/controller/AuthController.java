package com.daytask.controller;

import com.daytask.dto.AuthDtos.AuthResponse;
import com.daytask.dto.AuthDtos.LoginRequest;
import com.daytask.dto.AuthDtos.OAuthRequest;
import com.daytask.dto.AuthDtos.RegisterRequest;
import com.daytask.dto.AuthDtos.UserInfo;
import com.daytask.model.AppUser;
import com.daytask.repository.AppUserRepository;
import com.daytask.security.JwtService;
import jakarta.validation.Valid;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        String identifier = req.identifier().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByIdentifierIgnoreCase(identifier)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email or mobile already exists.");
        }

        AppUser user = new AppUser();
        user.setName(req.name().trim());
        user.setIdentifier(identifier);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setProvider(req.provider() != null && !req.provider().isBlank()
                ? req.provider().trim().toUpperCase(Locale.ROOT)
                : "EMAIL");
        user.setRole("ROLE_USER");

        AppUser saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(token, toUserInfo(saved)));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        String identifier = req.identifier().trim().toLowerCase(Locale.ROOT);
        AppUser user = userRepository.findByIdentifierIgnoreCase(identifier)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/mobile or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/mobile or password.");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserInfo(user));
    }

    @PostMapping("/oauth")
    public AuthResponse oauthLogin(@Valid @RequestBody OAuthRequest req) {
        String provider = req.provider().trim().toUpperCase(Locale.ROOT);
        String identifier = req.identifier().trim().toLowerCase(Locale.ROOT);

        AppUser user = userRepository.findByIdentifierIgnoreCase(identifier)
                .orElseGet(() -> {
                    AppUser created = new AppUser();
                    created.setName(req.name().trim());
                    created.setIdentifier(identifier);
                    created.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
                    created.setProvider(provider);
                    created.setRole("ROLE_USER");
                    return userRepository.save(created);
                });

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserInfo(user));
    }

    @GetMapping("/me")
    public UserInfo me(@AuthenticationPrincipal AppUser user) {
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated.");
        }
        return toUserInfo(user);
    }

    private UserInfo toUserInfo(AppUser user) {
        return new UserInfo(
                user.getId(),
                user.getName(),
                user.getIdentifier(),
                user.getProvider(),
                user.getRole()
        );
    }
}
