package com.hostel.controller;

import java.util.Collections;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


@RestController
@RequestMapping("/api")
public class HealthController {
	
	 @GetMapping("/healthcheck")
	    public Map<String, String> health() {
	        return Collections.singletonMap("status", "UP");
	    }

  
}