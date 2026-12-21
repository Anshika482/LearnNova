package com.learnova.storage;

import org.springframework.core.io.Resource;
import java.io.InputStream;

public interface FileStorageService {
    String store(InputStream inputStream, String extension);
    Resource loadAsResource(String storedFilename);
    void delete(String storedFilename);
}
