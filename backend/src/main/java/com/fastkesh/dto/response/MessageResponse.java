package com.fastkesh.dto.response;

/** {@code { "message": "..." }} — generic acknowledgement for mutations that return no entity. */
public record MessageResponse(String message) {
    public static MessageResponse of(String message) {
        return new MessageResponse(message);
    }
}
