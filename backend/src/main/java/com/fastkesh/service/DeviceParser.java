package com.fastkesh.service;

import org.springframework.stereotype.Service;

@Service
public class DeviceParser {

    public String parseDevice(String userAgent) {
        if (userAgent == null) return "Unknown Device";
        
        String ua = userAgent.toLowerCase();
        
        if (ua.contains("iphone")) return "iPhone";
        if (ua.contains("ipad")) return "iPad";
        if (ua.contains("android")) return "Android Device";
        if (ua.contains("macintosh") || ua.contains("mac os x")) {
            if (ua.contains("chrome")) return "Mac - Chrome";
            if (ua.contains("safari")) return "Mac - Safari";
            return "Mac";
        }
        if (ua.contains("windows")) {
            if (ua.contains("chrome")) return "Windows - Chrome";
            if (ua.contains("edge")) return "Windows - Edge";
            return "Windows PC";
        }
        if (ua.contains("linux")) return "Linux PC";
        
        return "Desktop Browser";
    }
}
