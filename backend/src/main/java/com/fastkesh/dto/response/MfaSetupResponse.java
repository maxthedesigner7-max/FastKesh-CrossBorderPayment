package com.fastkesh.dto.response;

/** TOTP enrolment payload: the shared secret and an otpauth:// URI for the QR code. */
public record MfaSetupResponse(String secret, String qrUri) {}
