package app.wishora.common.api;

public record ApiEnvelope<T>(boolean success, T data, ApiError error) {
    public static <T> ApiEnvelope<T> success(T data) {
        return new ApiEnvelope<>(true, data, null);
    }

    public static ApiEnvelope<Void> failure(String code, String message) {
        return new ApiEnvelope<>(false, null, new ApiError(code, message));
    }

    public static ApiEnvelope<Void> failure(String code, String message, java.util.Map<String, String> details) {
        return new ApiEnvelope<>(false, null, new ApiError(code, message, details));
    }
}
