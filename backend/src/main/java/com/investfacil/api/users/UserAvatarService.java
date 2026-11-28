package com.investfacil.api.users;

import com.investfacil.api.common.error.BusinessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.Instant;
import java.util.Iterator;
import java.util.UUID;

@Service
public class UserAvatarService {

    private static final int MAX_BYTES = 2 * 1024 * 1024;
    private static final int MAX_DIMENSION = 2048;

    private final UserRepository users;
    private final UserAvatarRepository avatars;

    public UserAvatarService(UserRepository users, UserAvatarRepository avatars) {
        this.users = users;
        this.avatars = avatars;
    }

    @Transactional
    public User upload(UUID userId, MultipartFile file) {
        AvatarPayload payload = validate(file);
        User user = users.findById(userId)
                .orElseThrow(() -> BusinessException.notFound("Usuário não encontrado."));

        UserAvatar avatar = avatars.findById(userId).orElseGet(UserAvatar::new);
        avatar.setUserId(userId);
        avatar.setContentType(payload.contentType());
        avatar.setData(payload.data());
        avatar.setUpdatedAt(Instant.now());
        avatars.save(avatar);

        user.setAvatarUpdatedAt(avatar.getUpdatedAt());
        return users.save(user);
    }

    @Transactional
    public User delete(UUID userId) {
        User user = users.findById(userId)
                .orElseThrow(() -> BusinessException.notFound("Usuário não encontrado."));
        avatars.findById(userId).ifPresent(avatars::delete);
        if (user.getAvatarUpdatedAt() != null) {
            user.setAvatarUpdatedAt(null);
            users.save(user);
        }
        return user;
    }

    @Transactional(readOnly = true)
    public Avatar get(UUID userId) {
        return avatars.findById(userId)
                .map(avatar -> new Avatar(avatar.getContentType(), avatar.getData()))
                .orElseThrow(() -> BusinessException.notFound("Foto de perfil não encontrada."));
    }

    private AvatarPayload validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw BusinessException.badRequest("AVATAR_EMPTY", "Selecione uma imagem para enviar.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw BusinessException.badRequest("AVATAR_TOO_LARGE", "A imagem deve ter no máximo 2 MB.");
        }

        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException ex) {
            throw BusinessException.badRequest("AVATAR_INVALID", "Não foi possível ler a imagem.");
        }

        String contentType = detectContentType(data);
        if (contentType == null) {
            throw BusinessException.badRequest("AVATAR_INVALID", "Envie uma imagem JPG ou PNG.");
        }
        validateDimensions(data);
        return new AvatarPayload(contentType, data);
    }

    private static String detectContentType(byte[] data) {
        boolean jpeg = data.length >= 3
                && (data[0] & 0xFF) == 0xFF
                && (data[1] & 0xFF) == 0xD8
                && (data[2] & 0xFF) == 0xFF;
        if (jpeg) return "image/jpeg";

        boolean png = data.length >= 8
                && (data[0] & 0xFF) == 0x89
                && data[1] == 'P'
                && data[2] == 'N'
                && data[3] == 'G'
                && data[4] == 0x0D
                && data[5] == 0x0A
                && data[6] == 0x1A
                && data[7] == 0x0A;
        return png ? "image/png" : null;
    }

    private static void validateDimensions(byte[] data) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(data))) {
            if (input == null) {
                throw invalidImage();
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw invalidImage();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > MAX_DIMENSION || height > MAX_DIMENSION) {
                    throw BusinessException.badRequest("AVATAR_DIMENSIONS",
                            "A imagem deve ter no máximo 2048 x 2048 px.");
                }
            } finally {
                reader.dispose();
            }
        } catch (IOException ex) {
            throw invalidImage();
        }
    }

    private static BusinessException invalidImage() {
        return BusinessException.badRequest("AVATAR_INVALID", "Envie uma imagem JPG ou PNG válida.");
    }

    public record Avatar(String contentType, byte[] data) {
    }

    private record AvatarPayload(String contentType, byte[] data) {
    }
}
