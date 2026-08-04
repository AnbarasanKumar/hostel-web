//package com.hostel.config;
//
//import java.util.List;
//
//import org.springframework.context.annotation.Bean;
//import org.springframework.context.annotation.Configuration;
//import org.springframework.security.authentication.AuthenticationManager;
//import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
//import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
//import org.springframework.security.config.annotation.web.builders.HttpSecurity;
//import org.springframework.security.config.http.SessionCreationPolicy;
//import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
//import org.springframework.security.crypto.password.PasswordEncoder;
//import org.springframework.security.web.SecurityFilterChain;
//import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
//import org.springframework.web.cors.CorsConfiguration;
//import org.springframework.web.cors.CorsConfigurationSource;
//import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
//import org.springframework.web.multipart.support.MultipartFilter;
//
//import com.hostel.utils.HostelStatusAccessFilter;
//import com.hostel.utils.JwtAuthFilter;
//import com.hostel.utils.SubscriptionAccessFilter;
//
//import lombok.RequiredArgsConstructor;
//
//@Configuration
//@RequiredArgsConstructor
//@EnableMethodSecurity
//public class SecurityConfig {
//
//    private final JwtAuthFilter jwtAuthFilter;
//    private final HostelStatusAccessFilter hostelStatusAccessFilter;
//    private final SubscriptionAccessFilter subscriptionAccessFilter;
//
//    // =====================================================
//    // MAIN SECURITY FILTER
//    // =====================================================
//    @Bean
//    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
//
//        http
//            .csrf(csrf -> csrf.disable())
//            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
//            .sessionManagement(session ->
//                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
//            )
//            .authorizeHttpRequests(auth -> auth
//                    .requestMatchers(
//                            "/api/auth/**",
//                            "/actuator/**",
//                            "/uploads/**"
//                    ).permitAll()
//                    // SUPER_ADMIN-only route guard at filter level (defence-in-depth;
//                    // @PreAuthorize on the controller is the primary guard)
//                    .requestMatchers("/api/super-admin/**").hasRole("SUPER_ADMIN")
//                    .anyRequest().authenticated()
//            )
//            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
//            // Runs right after JWT auth populates the SecurityContext, so
//            // both filters can see the authenticated user's role/hostel
//            // before any controller/@PreAuthorize check runs. Hostel
//            // operational status (Active/Inactive/Suspended) is checked
//            // first — it applies to Admin+Warden+Tenant — then billing
//            // status (Active/Expired subscription), which is ADMIN-only.
//            .addFilterAfter(hostelStatusAccessFilter, JwtAuthFilter.class)
//            .addFilterAfter(subscriptionAccessFilter, HostelStatusAccessFilter.class);
//
//        return http.build();
//    }
//
//    // =====================================================
//    // AUTHENTICATION MANAGER
//    // =====================================================
//    @Bean
//    public AuthenticationManager authenticationManager(
//            AuthenticationConfiguration config
//    ) throws Exception {
//        return config.getAuthenticationManager();
//    }
//
//    // =====================================================
//    // PASSWORD ENCODER
//    // =====================================================
//    @Bean
//    public PasswordEncoder passwordEncoder() {
//        return new BCryptPasswordEncoder(8);
//    }
//
//    // =====================================================
//    // CORS  (React / Vite)
//    // =====================================================
//    @Bean
//    public CorsConfigurationSource corsConfigurationSource() {
//        CorsConfiguration config = new CorsConfiguration();
//
//        config.setAllowedOrigins(List.of("http://localhost:5173"));
//        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
//        config.setAllowedHeaders(List.of("*"));
//        config.setAllowCredentials(true);
//
//        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
//        source.registerCorsConfiguration("/**", config);
//
//        return source;
//    }
//    
//    @Bean
//    public MultipartFilter multipartFilter() {
//        MultipartFilter multipartFilter = new MultipartFilter();
//        multipartFilter.setMultipartResolverBeanName("multipartResolver");
//        return multipartFilter;
//    }
//}




































package com.hostel.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.multipart.support.MultipartFilter;

import com.hostel.utils.HostelStatusAccessFilter;
import com.hostel.utils.JwtAuthFilter;
import com.hostel.utils.SubscriptionAccessFilter;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final HostelStatusAccessFilter hostelStatusAccessFilter;
    private final SubscriptionAccessFilter subscriptionAccessFilter;

    // =====================================================
    // MAIN SECURITY FILTER
    // =====================================================
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session ->
                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth
                    .requestMatchers(
                            "/api/auth/**",
                            "/actuator/**",
                            "/uploads/**",
                            "/api/hostels/**",
                            "/api/tenants/public-register"
                    ).permitAll()
                    // SUPER_ADMIN-only route guard at filter level (defence-in-depth;
                    // @PreAuthorize on the controller is the primary guard)
                    .requestMatchers("/api/super-admin/**").hasRole("SUPER_ADMIN")
                    .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            // Runs right after JWT auth populates the SecurityContext, so
            // both filters can see the authenticated user's role/hostel
            // before any controller/@PreAuthorize check runs. Hostel
            // operational status (Active/Inactive/Suspended) is checked
            // first — it applies to Admin+Warden+Tenant — then billing
            // status (Active/Expired subscription), which is ADMIN-only.
            .addFilterAfter(hostelStatusAccessFilter, JwtAuthFilter.class)
            .addFilterAfter(subscriptionAccessFilter, HostelStatusAccessFilter.class);

        return http.build();
    }

    // =====================================================
    // AUTHENTICATION MANAGER
    // =====================================================
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config
    ) throws Exception {
        return config.getAuthenticationManager();
    }

    // =====================================================
    // PASSWORD ENCODER
    // =====================================================
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(8);
    }

    // =====================================================
    // CORS  (React / Vite)
    // =====================================================
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(List.of("http://localhost:5173"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        // ── NEW: without this, JwtAuthFilter's X-Account-Deactivated response
        // header (used to force-logout a checked-out/absconded tenant whose
        // token is still being used) is invisible to frontend JS on this
        // cross-origin (5173 -> 8080) setup — the browser strips
        // non-"safelisted" response headers from fetch/XHR unless the
        // server explicitly exposes them. ──
        config.setExposedHeaders(List.of("X-Account-Deactivated"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return source;
    }
    
    @Bean
    public MultipartFilter multipartFilter() {
        MultipartFilter multipartFilter = new MultipartFilter();
        multipartFilter.setMultipartResolverBeanName("multipartResolver");
        return multipartFilter;
    }
}