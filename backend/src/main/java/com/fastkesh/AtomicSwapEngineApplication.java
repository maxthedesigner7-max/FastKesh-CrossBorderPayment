package com.fastkesh;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.data.redis.RedisRepositoriesAutoConfiguration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication(exclude = {RedisRepositoriesAutoConfiguration.class})
@EnableAsync
@EnableScheduling
@EnableJpaRepositories(basePackages = "com.fastkesh.repository")
public class AtomicSwapEngineApplication {

    public static void main(String[] args) {
        SpringApplication.run(AtomicSwapEngineApplication.class, args);
    }
}
