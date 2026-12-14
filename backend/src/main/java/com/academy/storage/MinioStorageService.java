package com.academy.storage;

import com.academy.config.AppProperties;
import io.minio.*;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.InputStream;

@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "minio", matchIfMissing = true)
public class MinioStorageService implements ObjectStorageService {

    private static final Logger log = LoggerFactory.getLogger(MinioStorageService.class);

    private final MinioClient minioClient;
    private final String bucket;

    public MinioStorageService(AppProperties props) {
        AppProperties.Storage.Minio cfg = props.storage().minio();
        this.bucket = cfg.bucket();
        this.minioClient = MinioClient.builder()
                .endpoint(cfg.endpoint())
                .credentials(cfg.accessKey(), cfg.secretKey())
                .build();
    }

    @PostConstruct
    public void ensureBucket() {
        try {
            boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
            if (!exists) {
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
                log.info("Created MinIO bucket: {}", bucket);
            }
        } catch (Exception e) {
            log.warn("Could not verify/create MinIO bucket '{}' at startup: {}", bucket, e.getMessage());
        }
    }

    @Override
    public void putObject(String key, InputStream inputStream, long size, String contentType) {
        try {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucket)
                    .object(key)
                    .stream(inputStream, size, -1)
                    .contentType(contentType != null ? contentType : "application/octet-stream")
                    .build());
        } catch (Exception e) {
            throw new RuntimeException("MinIO 업로드 실패: " + key, e);
        }
    }

    @Override
    public void putBytes(String key, byte[] bytes, String contentType) {
        putObject(key, new ByteArrayInputStream(bytes), bytes.length, contentType);
    }

    @Override
    public InputStream getObject(String key) {
        try {
            return minioClient.getObject(GetObjectArgs.builder().bucket(bucket).object(key).build());
        } catch (Exception e) {
            throw new RuntimeException("MinIO 파일 조회 실패: " + key, e);
        }
    }

    @Override
    public byte[] getBytes(String key) {
        try (InputStream is = getObject(key)) {
            return is.readAllBytes();
        } catch (Exception e) {
            throw new RuntimeException("MinIO 바이트 읽기 실패: " + key, e);
        }
    }

    @Override
    public void deleteObject(String key) {
        if (key == null || key.isBlank()) return;
        try {
            minioClient.removeObject(RemoveObjectArgs.builder().bucket(bucket).object(key).build());
        } catch (Exception e) {
            log.warn("MinIO 삭제 실패 ({}): {}", key, e.getMessage());
        }
    }
}