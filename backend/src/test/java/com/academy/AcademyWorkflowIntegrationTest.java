package com.academy;

import com.academy.domain.submission.SubmissionRepository;
import com.academy.domain.user.User;
import com.academy.domain.user.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AcademyWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Test
    void publicOverviewAccessibleWithoutLogin_assignmentsRequireLogin() throws Exception {
        mockMvc.perform(get("/api/public/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.academyName").value("아틀리에 아카데미"))
                .andExpect(jsonPath("$.categories").isArray());

        mockMvc.perform(get("/api/assignments"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void studentSignupPending_blockedUntilInstructorApproves() throws Exception {
        String signupJson = objectMapper.writeValueAsString(Map.of(
                "email", "newstudent@test.local",
                "password", "pass1234!",
                "name", "신규학생"
        ));
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupJson))
                .andExpect(status().isCreated());

        // 승인 전 로그인 차단 (403)
        String loginJson = objectMapper.writeValueAsString(Map.of(
                "email", "newstudent@test.local",
                "password", "pass1234!"
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson))
                .andExpect(status().isForbidden());

        // 강사 로그인 후 승인 처리
        MockHttpSession instructorSession = loginAs("instructor@test.local", "password123!");
        User newStudent = userRepository.findByEmailIgnoreCase("newstudent@test.local").orElseThrow();

        mockMvc.perform(patch("/api/admin/users/" + newStudent.getId())
                        .session(instructorSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"approvalStatus\":\"APPROVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("APPROVED"));

        // 승인 후 학생 로그인 성공 및 과제 열람 가능
        MockHttpSession studentSession = loginAs("newstudent@test.local", "pass1234!");
        mockMvc.perform(get("/api/assignments").session(studentSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // 학생은 우수작 Pin 권한 없음 (403)
        Long sampleSubId = submissionRepository.findAll().get(0).getId();
        mockMvc.perform(patch("/api/submissions/" + sampleSubId + "/pin").session(studentSession))
                .andExpect(status().isForbidden());
    }

    @Test
    void seededSubmissionsHaveThumbnailsAndCompareEndpointWorks() throws Exception {
        MockHttpSession instructorSession = loginAs("instructor@test.local", "password123!");
        var subs = submissionRepository.findAll();
        assertThat(subs.size()).isGreaterThanOrEqualTo(2);

        Long id1 = subs.get(0).getId();
        Long id2 = subs.get(1).getId();

        mockMvc.perform(get("/api/submissions/compare")
                        .param("ids", id1 + "," + id2)
                        .session(instructorSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].officialFeedback.content").isNotEmpty())
                .andExpect(jsonPath("$[0].thumbnailUrl").isNotEmpty());
    }

    private MockHttpSession loginAs(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("email", email, "password", password));
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }
}