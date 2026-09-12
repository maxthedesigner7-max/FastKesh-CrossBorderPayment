package com.fastkesh.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Locale;

/** Request-side paging rules shared by every paginated list: 0-based page, bounded size. */
public final class Paging {

    public static final int DEFAULT_SIZE = 20;
    public static final int MAX_SIZE = 200;

    private Paging() {}

    public static Pageable of(Integer page, Integer size, Sort sort) {
        int p = page == null ? 0 : Math.max(0, page);
        int s = size == null ? DEFAULT_SIZE : Math.min(MAX_SIZE, Math.max(1, size));
        return PageRequest.of(p, s, sort);
    }

    /**
     * Same, for a comma-separated list of values ("COMPLETED,VERIFIED"). Blank
     * or "ALL" means "no filter" (null, not an empty list — an empty IN matches
     * nothing).
     */
    public static <E extends Enum<E>> java.util.List<E> parseEnums(Class<E> type, String value, String param) {
        if (value == null || value.isBlank() || value.equalsIgnoreCase("ALL")) return null;
        java.util.List<E> out = new java.util.ArrayList<>();
        for (String part : value.split(",")) {
            E e = parseEnum(type, part, param);
            if (e != null) out.add(e);
        }
        return out.isEmpty() ? null : out;
    }

    /** Enum filter from a query param: blank means "no filter"; an unknown value is a 400. */
    public static <E extends Enum<E>> E parseEnum(Class<E> type, String value, String param) {
        if (value == null || value.isBlank() || value.equalsIgnoreCase("ALL")) return null;
        try {
            return Enum.valueOf(type, value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Unknown " + param + ": " + value);
        }
    }
}
