package com.academy.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Storage storage,
        Gotenberg gotenberg,
        Admin admin,
        boolean seedSampleData
) {
    public record Storage(String type, String localDir, Minio minio) {
        public record Minio(String endpoint, String accessKey, String secretKey, String bucket) {}
    }

    public record Gotenberg(String url) {}

    public record Admin(String email, String password, String name) {}
}