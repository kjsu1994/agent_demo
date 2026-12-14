package com.academy.storage;

import com.academy.config.AppProperties;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "local")
public class LocalDiskStorageService implements ObjectStorageService {

    private final Path rootDir;

    public LocalDiskStorageService(AppProperties props) {
        this.rootDir = Path.of(props.storage().localDir()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(rootDir);
        } catch (IOException e) {
            throw new RuntimeException("로컬 스토리지 디렉토리 생성 실패: " + rootDir, e);
        }
    }

    private Path resolveSafe(String key) {
        Path resolved = rootDir.resolve(key).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new IllegalArgumentException("잘못된 파일 키입니다.");
        }
        return resolved;
    }

    @Override
    public void putObject(String key, InputStream inputStream, long size, String contentType) {
        try {
            Path target = resolveSafe(key);
            Files.createDirectories(target.getParent());
            Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("로컬 파일 저장 실패: " + key, e);
        }
    }

    @Override
    public void putBytes(String key, byte[] bytes, String contentType) {
        try {
            Path target = resolveSafe(key);
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
        } catch (IOException e) {
            throw new RuntimeException("로컬 파일 저장 실패: " + key, e);
        }
    }

    @Override
    public InputStream getObject(String key) {
        try {
            return Files.newInputStream(resolveSafe(key));
        } catch (IOException e) {
            throw new RuntimeException("로컬 파일 조회 실패: " + key, e);
        }
    }

    @Override
    public byte[] getBytes(String key) {
        try {
            return Files.readAllBytes(resolveSafe(key));
        } catch (IOException e) {
            throw new RuntimeException("로컬 파일 읽기 실패: " + key, e);
        }
    }

    @Override
    public void deleteObject(String key) {
        if (key == null || key.isBlank()) return;
        try {
            Files.deleteIfExists(resolveSafe(key));
        } catch (IOException ignored) {}
    }
}