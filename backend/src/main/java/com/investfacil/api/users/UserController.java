package com.investfacil.api.users;

import com.investfacil.api.common.security.CurrentUser;
import com.investfacil.api.common.security.RefreshCookieService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
public class UserController {

    private final UserService userService;
    private final AccountDeletionService accountDeletion;
    private final RefreshCookieService cookies;

    public UserController(UserService userService, AccountDeletionService accountDeletion,
                          RefreshCookieService cookies) {
        this.userService = userService;
        this.accountDeletion = accountDeletion;
        this.cookies = cookies;
    }

    @GetMapping
    public UserDtos.UserView me(@AuthenticationPrincipal CurrentUser principal) {
        return UserDtos.UserView.from(userService.require(principal.id()));
    }

    @PatchMapping
    public UserDtos.UserView update(@AuthenticationPrincipal CurrentUser principal,
                                    @Valid @RequestBody UserDtos.UpdateProfileRequest request) {
        return UserDtos.UserView.from(
                userService.updateProfile(principal.id(), request.name(), request.avatarUrl(),
                        request.timezone()));
    }

    @DeleteMapping
    public ResponseEntity<Void> delete(@AuthenticationPrincipal CurrentUser principal,
                                       @Valid @RequestBody UserDtos.DeleteAccountRequest request,
                                       HttpServletResponse response) {
        accountDeletion.delete(principal.id(), request.password(), request.confirmation());
        cookies.clear(response);
        return ResponseEntity.noContent().build();
    }
}
