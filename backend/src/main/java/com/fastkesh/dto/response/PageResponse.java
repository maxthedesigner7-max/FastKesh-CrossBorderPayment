package com.fastkesh.dto.response;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

/**
 * One page of an admin list: the rows, where they sit in the whole result, and
 * (optionally) KPI aggregates computed over the whole filtered-or-not table so
 * summary cards stay correct no matter which page is showing.
 *
 * <pre>{ "items": [...], "page": 0, "size": 20, "total": 1234, "totalPages": 62, "summary": {...} }</pre>
 * {@code page} is 0-based. {@code summary} is omitted when null.
 */
public record PageResponse<T>(List<T> items, int page, int size, long total, int totalPages,
                              Map<String, Object> summary) {

    public static <T> PageResponse<T> of(Page<T> p) {
        return of(p, null);
    }

    public static <T> PageResponse<T> of(Page<T> p, Map<String, Object> summary) {
        return new PageResponse<>(p.getContent(), p.getNumber(), p.getSize(), p.getTotalElements(),
                p.getTotalPages(), summary);
    }

    public static <E, T> PageResponse<T> of(Page<E> p, Function<E, T> mapper, Map<String, Object> summary) {
        return new PageResponse<>(p.getContent().stream().map(mapper).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages(), summary);
    }
}
