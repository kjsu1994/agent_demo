package com.academy.domain.user;

import com.academy.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;

    public AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<UserDto.UserResponse> listUsers(@RequestParam(required = false) ApprovalStatus status) {
        List<User> users = (status != null)
                ? userRepository.findByApprovalStatusOrderByCreatedAtDesc(status)
                : userRepository.findAllByOrderByCreatedAtDesc();
        return users.stream().map(UserDto.UserResponse::from).toList();
    }

    @PatchMapping("/{userId}")
    public ResponseEntity<UserDto.UserResponse> updateUser(
            @PathVariable Long userId,
            @RequestBody UserDto.ApprovalUpdateRequest req
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        if (req.approvalStatus() != null) {
            user.setApprovalStatus(req.approvalStatus());
        }
        if (req.role() != null) {
            user.setRole(req.role());
        }
        userRepository.save(user);
        return ResponseEntity.ok(UserDto.UserResponse.from(user));
    }
}