package com.hostel.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

/**
 * Spring Boot 4 + Jackson 3 no longer auto-configures a classic
 * com.fasterxml.jackson.databind.ObjectMapper bean — Spring Boot's
 * JacksonAutoConfiguration now only produces a JsonMapper / XmlMapper
 * (see the Spring Boot 4.0 migration guide).
 *
 * This app still uses the classic ObjectMapper directly in a few places
 * (e.g. com.hostel.utils.SubscriptionAccessFilter writes JSON error bodies
 * with it), so rather than rewriting every call site to the new JsonMapper
 * builder API right now, we provide the ObjectMapper bean ourselves. Spring
 * will then inject this into any constructor/field asking for ObjectMapper,
 * exactly as it did automatically before Spring Boot 4.
 *
 * NOTE: this is a stopgap, not a permanent fix. When there's time, migrate
 * ObjectMapper usages over to JsonMapper and this class can be deleted.
 */
@Configuration
public class JacksonConfig {

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }
}