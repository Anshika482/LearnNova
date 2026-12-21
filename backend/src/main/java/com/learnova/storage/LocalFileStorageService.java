package com.learnova.storage;

import com.learnova.common.ApiException;
import com.learnova.config.AppProperties;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class LocalFileStorageService implements FileStorageService {
    private final Path rootDir;

    public LocalFileStorageService(AppProperties props) {
        this.rootDir = Paths.get(props.getStorage().getDir()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize file storage directory.", e);
        }
    }

    @Override
    public String store(InputStream inputStream, String extension) {
        String safeExt = extension.replaceAll("[^a-zA-Z0-9]", "").toLowerCase();
        String storedName = UUID.randomUUID() + (safeExt.isEmpty() ? "" : "." + safeExt);
        Path target = rootDir.resolve(storedName).normalize();
        if (!target.startsWith(rootDir)) {
            throw ApiException.badRequest("INVALID_PATH", "Invalid storage path.");
        }
        try {
            Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
            return storedName;
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store uploaded file.", e);
        }
    }

    @Override
    public Resource loadAsResource(String storedFilename) {
        try {
            Path file = rootDir.resolve(storedFilename).normalize();
            if (!file.startsWith(rootDir) || !Files.exists(file)) {
                throw ApiException.notFound("Stored document file is not available.");
            }
            return new UrlResource(file.toUri());
        } catch (IOException e) {
            throw ApiException.notFound("Stored document file could not be read.");
        }
    }

    @Override
    public void delete(String storedFilename) {
        try {
            Path file = rootDir.resolve(storedFilename).normalize();
            if (file.startsWith(rootDir)) {
                Files.deleteIfExists(file);
            }
        } catch (IOException ignored) { }
    }
}
