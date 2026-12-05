package com.daytask.repository;

import com.daytask.model.AppUser;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByIdentifierIgnoreCase(String identifier);
    boolean existsByIdentifierIgnoreCase(String identifier);
}
