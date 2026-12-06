package com.daytask.controller;

import com.daytask.model.AppUser;
import com.daytask.model.Subscription;
import com.daytask.repository.SubscriptionRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Locale;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final SubscriptionRepository subscriptionRepository;

    public BillingController(SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    public record CheckoutRequest(
            @NotBlank(message = "Plan is required.")
            String plan,
            String billingCycle,
            @NotBlank(message = "Payment method is required.")
            String paymentMethod,
            @NotBlank(message = "Payment details are required.")
            @Size(max = 100)
            String paymentLabel
    ) {}

    @GetMapping("/subscription")
    public Map<String, Object> getSubscription(@AuthenticationPrincipal AppUser user) {
        return subscriptionRepository.findByOwnerId(user.getId())
                .<Map<String, Object>>map(sub -> Map.of(
                        "plan", sub.getPlan(),
                        "billingCycle", sub.getBillingCycle(),
                        "paymentMethod", sub.getPaymentMethod(),
                        "paymentLabel", sub.getPaymentLabel(),
                        "amountUsd", sub.getAmountUsd(),
                        "status", sub.getStatus()
                ))
                .orElseGet(() -> Map.of(
                        "plan", "STARTER",
                        "billingCycle", "MONTHLY",
                        "paymentMethod", "NONE",
                        "paymentLabel", "",
                        "amountUsd", 0,
                        "status", "ACTIVE"
                ));
    }

    @PostMapping("/checkout")
    public Subscription checkout(
            @AuthenticationPrincipal AppUser user,
            @Valid @RequestBody CheckoutRequest req
    ) {
        String plan = req.plan().trim().toUpperCase(Locale.ROOT);
        String cycle = "ANNUAL".equalsIgnoreCase(req.billingCycle()) ? "ANNUAL" : "MONTHLY";
        int monthlyPrice = switch (plan) {
            case "PRO" -> 8;
            case "TEAM" -> 18;
            default -> 0;
        };
        int amount = "ANNUAL".equals(cycle) ? monthlyPrice * 10 : monthlyPrice;

        Subscription sub = subscriptionRepository.findByOwnerId(user.getId())
                .orElseGet(Subscription::new);
        sub.setOwnerId(user.getId());
        sub.setPlan(plan);
        sub.setBillingCycle(cycle);
        sub.setPaymentMethod(req.paymentMethod().trim().toUpperCase(Locale.ROOT));
        sub.setPaymentLabel(req.paymentLabel().trim());
        sub.setAmountUsd(amount);
        sub.setStatus("ACTIVE");
        return subscriptionRepository.save(sub);
    }
}
