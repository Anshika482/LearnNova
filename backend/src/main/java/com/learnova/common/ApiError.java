package com.learnova.common;

import java.time.Instant;
import java.util.Map;

public record ApiError(
        boolean success,
        String code,
        String message,
        Map<String, String> fieldErrors,
        Instant timestamp
) {
    public static ApiError of(String code, String message) {
        return new ApiError(false, code, message, null, Instant.now());
    }

    public static ApiError of(String code, String message, Map<String, String> fieldErrors) {
        return new ApiError(false, code, message, fieldErrors, Instant.now());
    }
}
