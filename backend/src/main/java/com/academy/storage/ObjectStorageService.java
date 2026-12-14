package com.academy.storage;

import java.io.InputStream;

public interface ObjectStorageService {
    void putObject(String key, InputStream inputStream, long size, String contentType);
    void putBytes(String key, byte[] bytes, String contentType);
    InputStream getObject(String key);
    byte[] getBytes(String key);
    void deleteObject(String key);
}