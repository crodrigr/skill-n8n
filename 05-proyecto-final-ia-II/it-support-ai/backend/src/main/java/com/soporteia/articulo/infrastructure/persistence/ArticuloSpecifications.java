package com.soporteia.articulo.infrastructure.persistence;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.soporteia.articulo.domain.ArticuloFiltro;

import jakarta.persistence.criteria.Predicate;

final class ArticuloSpecifications {

    private ArticuloSpecifications() {
    }

    static Specification<ArticuloJpaEntity> desde(ArticuloFiltro f) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (f.categoriaId() != null) p.add(cb.equal(root.get("categoriaId"), f.categoriaId()));
            if (f.active() != null) p.add(cb.equal(root.get("active"), f.active()));
            if (f.verified() != null) p.add(cb.equal(root.get("verified"), f.verified()));
            if (f.texto() != null && !f.texto().isBlank()) {
                String like = "%" + escapar(f.texto().trim().toLowerCase()) + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("titulo")), like, '\\'),
                        cb.like(cb.lower(root.get("codigo")), like, '\\')));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    private static String escapar(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
