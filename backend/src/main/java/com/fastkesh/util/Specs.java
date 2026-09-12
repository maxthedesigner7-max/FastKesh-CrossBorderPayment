package com.fastkesh.util;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.Arrays;
import java.util.Locale;
import java.util.Objects;

/** Small building blocks for the admin list filters (JPA Specifications). A null spec means "no filter". */
public final class Specs {

    private Specs() {}

    /** AND of the non-null specs (all null → match everything). */
    @SafeVarargs
    public static <T> Specification<T> all(Specification<T>... specs) {
        return Arrays.stream(specs).filter(Objects::nonNull)
                .reduce(Specification.where(null), Specification::and);
    }

    public static <T> Specification<T> eq(String field, Object value) {
        return value == null ? null : (root, query, cb) -> cb.equal(root.get(field), value);
    }

    /** Field in a set of values. Null or empty means "no filter". */
    public static <T> Specification<T> in(String field, java.util.Collection<?> values) {
        return (values == null || values.isEmpty()) ? null
                : (root, query, cb) -> root.get(field).in(values);
    }

    /**
     * Case-insensitive "contains" across several fields, OR-ed. Fields that are not
     * strings (e.g. UUID ids) are cast to text. LIKE wildcards in the input are escaped.
     */
    public static <T> Specification<T> search(String q, String... fields) {
        if (q == null || q.isBlank()) return null;
        String like = "%" + q.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return (root, query, cb) -> cb.or(Arrays.stream(fields)
                .map(f -> cb.like(cb.lower(root.get(f).as(String.class)), like, '\\'))
                .toArray(Predicate[]::new));
    }
}
