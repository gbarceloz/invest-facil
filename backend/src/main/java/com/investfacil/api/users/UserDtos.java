package com.investfacil.api.users;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {
    }

    public record UpdateProfileRequest(
            @Size(min = 2, max = 120, message = "O nome deve ter entre 2 e 120 caracteres.")
            String name,
            @Size(max = 500, message = "A URL do avatar é muito longa.")
            @Pattern(regexp = "^$|^https://.*", message = "O avatar deve usar HTTPS.")
            String avatarUrl,
            @Size(max = 64, message = "O timezone é muito longo.")
            String timezone
    ) {
    }

    /**
     * Exclusão de conta. A confirmação literal evita chamadas acidentais.
     * Contas Google não têm senha conhecida; nesse caso a confirmação e o
     * access token são a prova de posse.
     */
    public record DeleteAccountRequest(
            @Size(max = 200, message = "Senha inválida.")
            String password,
            @jakarta.validation.constraints.NotBlank(message = "Confirme a exclusão.")
            String confirmation
    ) {
    }

    public record UserView(
            UUID id,
            String name,
            String email,
            String role,
            boolean emailVerified,
            boolean mfaEnabled,
            String avatarUrl,
            boolean avatarCustom,
            Instant createdAt,
            String timezone
    ) {
        public static UserView from(User user) {
            boolean custom = user.getAvatarUpdatedAt() != null;
            String avatarUrl = custom
                    ? "/api/v1/users/" + user.getId() + "/avatar?v="
                      + user.getAvatarUpdatedAt().toEpochMilli()
                    : user.getAvatarUrl();
            return new UserView(user.getId(), user.getName(), user.getEmail(),
                    user.getRole().name(), user.isVerified(), user.isMfaEnabled(),
                    avatarUrl, custom, user.getCreatedAt(), user.getTimezone());
        }
    }

    public record MessageResponse(String message) {
    }
}
