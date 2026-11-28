package com.investfacil.api.auth;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RegisterValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void shouldAcceptValidRegistration() {
        var request = new AuthDtos.RegisterRequest("Marina Lima", "marina@example.com", "Senha123");
        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void shouldRejectPasswordWithoutNumber() {
        var request = new AuthDtos.RegisterRequest("Marina Lima", "marina@example.com", "SenhaSegura");
        assertFalse(validator.validate(request).isEmpty());
    }

    @Test
    void shouldRejectInvalidEmail() {
        var request = new AuthDtos.RegisterRequest("Marina Lima", "nao-e-email", "Senha123");
        assertFalse(validator.validate(request).isEmpty());
    }

    @Test
    void shouldAcceptGoogleLoginWithoutMode() {
        var request = new AuthDtos.GoogleLoginRequest("credential", null);
        assertTrue(validator.validate(request).isEmpty());
        assertFalse(request.registration());
    }

    @Test
    void shouldAcceptGoogleRegistrationMode() {
        var request = new AuthDtos.GoogleLoginRequest("credential", "register");
        assertTrue(validator.validate(request).isEmpty());
        assertTrue(request.registration());
    }

    @Test
    void shouldRejectUnknownGoogleMode() {
        var request = new AuthDtos.GoogleLoginRequest("credential", "signup");
        assertFalse(validator.validate(request).isEmpty());
    }
}
