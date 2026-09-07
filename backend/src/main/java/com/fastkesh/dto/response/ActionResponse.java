package com.fastkesh.dto.response;

/** {@code { "success": true }} — boolean acknowledgement for a toggle-style action. */
public record ActionResponse(boolean success) {
    public static ActionResponse ok() {
        return new ActionResponse(true);
    }
}
