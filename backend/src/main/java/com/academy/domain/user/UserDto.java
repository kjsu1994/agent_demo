package com.academy.domain.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class UserDto {

    public record SignupRequest(
            @NotBlank(message = "이메일을 입력해 주세요.")
            @Email(message = "올바른 이메일 형식이 아닙니다.")
            String email,
            @NotBlank(message = "비밀번호를 입력해 주세요.")
            @Size(min = 6, max = 100, message = "비밀번호는 6자 이상이어야 합니다.")
            String password,
            @NotBlank(message = "이름을 입력해 주세요.")
            @Size(min = 2, max = 50, message = "이름은 2~50자여야 합니다.")
            String name
    ) {}

    public record LoginRequest(
            @NotBlank(message = "이메일을 입력해 주세요.")
            String email,
            @NotBlank(message = "비밀번호를 입력해 주세요.")
            String password
    ) {}

    public record UserResponse(
            Long id,
            String email,
            String name,
            UserRole role,
            ApprovalStatus approvalStatus,
            Instant createdAt
    ) {
        public static UserResponse from(User user) {
            return new UserResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getName(),
                    user.getRole(),
                    user.getApprovalStatus(),
                    user.getCreatedAt()
            );
        }
    }

    public record ApprovalUpdateRequest(
            ApprovalStatus approvalStatus,
            UserRole role
    ) {}
}